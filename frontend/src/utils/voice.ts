import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Wrapper para reconocimiento de voz nativo.
// - Web: usa Web Speech API (navegadores compatibles)
// - Nativo en Expo Go: NO disponible (requiere dev build). Avisamos al usuario.
// - Nativo en dev build / standalone: usa expo-speech-recognition

export type VoiceCallbacks = {
  onResult: (text: string) => void;
  onError?: (e: string) => void;
  onEnd?: () => void;
};

const isExpoGo = Constants.executionEnvironment === 'storeClient';

let webRecognition: any = null;
let nativeESR: any = null;
let nativeListenerSubs: any[] = [];

function getESR(): any {
  if (nativeESR) return nativeESR;
  if (Platform.OS === 'web' || isExpoGo) return null;
  try {
    nativeESR = require('expo-speech-recognition');
    return nativeESR;
  } catch {
    nativeESR = null;
    return null;
  }
}

export function isVoiceSupported(): boolean {
  if (Platform.OS === 'web') {
    return !!((globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition);
  }
  if (isExpoGo) return false;
  return !!getESR();
}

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
  }

  if (isExpoGo) {
    onError?.('El reconocimiento de voz nativo no funciona en Expo Go. Genera una APK con el botón Publish para usarlo.');
    return false;
  }

  const ESR = getESR();
  if (!ESR) {
    onError?.('Reconocimiento de voz no disponible. Requiere build nativo.');
    return false;
  }

  try {
    const perm = await ESR.ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm?.granted) {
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
    onError?.(e?.message || 'No se pudo iniciar el reconocimiento de voz');
    return false;
  }
}

export async function stopListening() {
  if (Platform.OS === 'web') {
    try { webRecognition?.stop(); } catch {}
    webRecognition = null;
    return;
  }
  if (isExpoGo) return;
  const ESR = getESR();
  if (!ESR) return;
  try {
    ESR.ExpoSpeechRecognitionModule.stop();
  } catch {}
  try {
    nativeListenerSubs.forEach(s => s?.remove?.());
  } catch {}
  nativeListenerSubs = [];
}
