import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { colors, radius, spacing } from '../../src/theme';
import { Header } from '../../src/components/UI';
import VoiceModal from '../../src/components/VoiceModal';
import { uid } from '../../src/utils/storage';

const BACKEND = process.env.EXPO_PUBLIC_BACKEND_URL;

type Msg = { id: string; role: 'user' | 'assistant'; text: string };

export default function IAScreen() {
  const sessionIdRef = useRef<string>(uid());
  const [messages, setMessages] = useState<Msg[]>([
    { id: 'welcome', role: 'assistant', text: '¡Hola, profe! Soy tu asistente IA. Puedo ayudarte a planear actividades, sugerir tareas, redactar comunicados a padres o explicar temas. ¿En qué te ayudo hoy?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: Msg = { id: uid(), role: 'user', text };
    setMessages(m => [...m, userMsg]);
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const res = await fetch(`${BACKEND}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionIdRef.current, message: text }),
      });
      const data = await res.json();
      const reply = data?.reply || 'No pude generar respuesta. Intenta de nuevo.';
      setMessages(m => [...m, { id: uid(), role: 'assistant', text: reply }]);
    } catch (e: any) {
      setMessages(m => [...m, { id: uid(), role: 'assistant', text: 'Error al contactar al asistente. Verifica tu conexión.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const sugerencias = [
    'Sugiere actividades para enseñar fracciones a 7°',
    'Dame ideas para una clase de Constitución sobre derechos',
    'Redacta un comunicado para padres sobre evaluación final',
    'Cómo motivar estudiantes desinteresados',
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Asistente IA"
        subtitle="Gemini · Ideas y planeación pedagógica"
        right={<Ionicons name="sparkles" size={22} color={colors.yellow} />}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.md }}
        >
          {messages.map(m => (
            <View
              key={m.id}
              style={[styles.bubbleRow, m.role === 'user' ? styles.rowRight : styles.rowLeft]}
              testID={`msg-${m.role}`}
            >
              {m.role === 'assistant' && (
                <View style={styles.avatar}>
                  <Ionicons name="sparkles" size={14} color="#fff" />
                </View>
              )}
              <View style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}>
                <Text style={[styles.bubbleText, m.role === 'user' && { color: '#fff' }]}>{m.text}</Text>
              </View>
            </View>
          ))}
          {loading && (
            <View style={[styles.bubbleRow, styles.rowLeft]}>
              <View style={styles.avatar}>
                <Ionicons name="sparkles" size={14} color="#fff" />
              </View>
              <View style={[styles.bubble, styles.bubbleAssistant, { flexDirection: 'row', gap: 6, alignItems: 'center' }]}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.bubbleText}>Pensando...</Text>
              </View>
            </View>
          )}

          {messages.length === 1 && (
            <View style={{ marginTop: spacing.md, gap: 8 }}>
              <Text style={styles.suggTitle}>Prueba con:</Text>
              {sugerencias.map(s => (
                <TouchableOpacity key={s} style={styles.suggChip} onPress={() => send(s)} testID={`suggestion-${s.slice(0, 10)}`}>
                  <Ionicons name="bulb-outline" size={16} color={colors.primary} />
                  <Text style={styles.suggText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.inputBar}>
          <TouchableOpacity style={styles.micInline} onPress={() => setVoiceOpen(true)} testID="ia-mic-btn">
            <Ionicons name="mic" size={22} color={colors.primary} />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Escribe tu pregunta..."
            placeholderTextColor={colors.gray}
            multiline
            testID="ia-input"
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.5 }]}
            onPress={() => send()}
            disabled={!input.trim() || loading}
            testID="ia-send-btn"
          >
            <Ionicons name="send" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => setInput(t)}
        title="Dictar a la IA"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: spacing.sm },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '78%', padding: spacing.md, borderRadius: 18 },
  bubbleAssistant: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  suggTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' },
  suggChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  suggText: { color: colors.text, flex: 1, fontSize: 13 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, padding: spacing.sm, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border },
  micInline: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, maxHeight: 120, color: colors.text, backgroundColor: '#fff' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
