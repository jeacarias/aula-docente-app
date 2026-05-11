import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import { startListening, stopListening } from '../utils/voice';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAccept: (text: string) => void;
  title?: string;
};

export default function VoiceModal({ visible, onClose, onAccept, title = 'Dictar por voz' }: Props) {
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      setTranscript('');
      setError(null);
      handleStart();
    } else {
      handleStop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (listening) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.25, duration: 600, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulse.stopAnimation();
      pulse.setValue(1);
    }
  }, [listening, pulse]);

  const handleStart = async () => {
    setError(null);
    setListening(true);
    const ok = await startListening({
      onResult: (text) => setTranscript(text),
      onError: (e) => {
        setError(e);
        setListening(false);
      },
      onEnd: () => setListening(false),
    });
    if (!ok) setListening(false);
  };

  const handleStop = async () => {
    await stopListening();
    setListening(false);
  };

  const handleAccept = () => {
    if (transcript.trim()) onAccept(transcript.trim());
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="voice-modal">
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>

          <View style={styles.micWrap}>
            <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulse }] }]} />
            <TouchableOpacity
              style={[styles.micBtn, listening && styles.micBtnActive]}
              onPress={listening ? handleStop : handleStart}
              testID="voice-mic-toggle"
            >
              <Ionicons name={listening ? 'stop' : 'mic'} size={48} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.statusText}>
            {listening ? 'Escuchando... habla ahora' : 'Toca el micrófono para empezar'}
          </Text>

          <View style={styles.transcriptBox}>
            {transcript ? (
              <Text style={styles.transcriptText}>{transcript}</Text>
            ) : (
              <Text style={styles.placeholder}>Tu texto aparecerá aquí...</Text>
            )}
            {listening && !transcript && <ActivityIndicator color={colors.primary} />}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.actions}>
            <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={onClose} testID="voice-cancel-btn">
              <Text style={styles.btnGhostText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnPrimary, !transcript.trim() && styles.btnDisabled]}
              onPress={handleAccept}
              disabled={!transcript.trim()}
              testID="voice-accept-btn"
            >
              <Text style={styles.btnPrimaryText}>Usar texto</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.lg, paddingBottom: spacing.xl },
  handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: spacing.md },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: spacing.lg },
  micWrap: { alignItems: 'center', justifyContent: 'center', height: 140, marginBottom: spacing.md },
  pulseRing: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: colors.primary, opacity: 0.15 },
  micBtn: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  micBtnActive: { backgroundColor: colors.red },
  statusText: { textAlign: 'center', color: colors.textSecondary, marginBottom: spacing.md },
  transcriptBox: { minHeight: 100, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  transcriptText: { fontSize: 16, color: colors.text, lineHeight: 22 },
  placeholder: { color: colors.textSecondary, fontStyle: 'italic' },
  error: { color: colors.red, textAlign: 'center', marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surfaceAlt },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
});
