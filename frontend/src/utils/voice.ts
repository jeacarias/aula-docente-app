import { Platform } from 'react-native';

// Wrapper para reconocimiento de voz nativo
// En web usa Web Speech API. En nativo usa expo-speech-recognition.
// En Expo Go, expo-speech-recognition no funciona, mostrar mensaje.

export type VoiceCallbacks = {
  onResult: (text: string) => void;
  onError?: (e: string) => void;
  onEnd?: () => void;
};

let webRecognition: any = null;
let nativeListenerSubs: any[] = [];

export async function startListening({ onResult, onError, onEnd }: VoiceCallbacks): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      const SpeechRecognition: any =
        (globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        onError?.('Tu navegador no soporta reconocimiento de voz');
        return false;
      }
      webRecognition = new SpeechRecognition();
      webRecognition.lang = 'es-CO';
      webRecognition.interimResults = true;
      webRecognition.continuous = false;
      let finalText = '';
      webRecognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalText += t;
          else interim += t;
        }
        onResult((finalText + ' ' + interim).trim());
      };
      webRecognition.onerror = (e: any) => onError?.(e.error || 'Error');
      webRecognition.onend = () => {
        onEnd?.();
        webRecognition = null;
      };
      webRecognition.start();
      return true;
    } catch (e: any) {
      onError?.(e?.message || 'Error iniciando voz');
      return false;
    }
  } else {
    try {
      const ESR: any = require('expo-speech-recognition');
      const { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } = ESR;
      const perm = await ESR.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        onError?.('Permiso de micrófono denegado');
        return false;
      }
      let accum = '';
      const subResult = ESR.ExpoSpeechRecognitionModule.addListener('result', (ev: any) => {
        const t = ev?.results?.[0]?.transcript ?? '';
        if (ev?.isFinal) {
          accum = (accum + ' ' + t).trim();
          onResult(accum);
        } else {
          onResult((accum + ' ' + t).trim());
        }
      });
      const subError = ESR.ExpoSpeechRecognitionModule.addListener('error', (ev: any) => {
        onError?.(ev?.error || 'Error');
      });
      const subEnd = ESR.ExpoSpeechRecognitionModule.addListener('end', () => {
        onEnd?.();
      });
      nativeListenerSubs = [subResult, subError, subEnd];
      ESR.ExpoSpeechRecognitionModule.start({
        lang: 'es-CO',
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: false,
      });
      return true;
    } catch (e: any) {
      onError?.('Reconocimiento de voz no disponible en Expo Go. Construye una APK/IPA nativa.');
      return false;
    }
  }
}

export async function stopListening() {
  if (Platform.OS === 'web') {
    try { webRecognition?.stop(); } catch {}
    webRecognition = null;
  } else {
    try {
      const ESR: any = require('expo-speech-recognition');
      ESR.ExpoSpeechRecognitionModule.stop();
      nativeListenerSubs.forEach(s => s?.remove?.());
      nativeListenerSubs = [];
    } catch {}
  }
}
