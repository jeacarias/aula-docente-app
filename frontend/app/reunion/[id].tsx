import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Card } from '../../src/components/UI';
import VoiceModal from '../../src/components/VoiceModal';
import { eventosStore, Evento, tareasStore } from '../../src/utils/storage';

export default function ReunionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [evento, setEvento] = useState<Evento | null>(null);
  const [apuntes, setApuntes] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [nuevaTarea, setNuevaTarea] = useState('');

  const load = useCallback(async () => {
    const ev = await eventosStore.byId(id as string);
    setEvento(ev);
    setApuntes(ev?.apuntes || '');
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const guardarApuntes = async () => {
    await eventosStore.update(id as string, { apuntes });
    Alert.alert('Guardado', 'Apuntes guardados correctamente.');
  };

  const eliminarEvento = () => {
    Alert.alert('Eliminar', '¿Eliminar este evento?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await eventosStore.remove(id as string); router.back(); } },
    ]);
  };

  const agregarTarea = async () => {
    if (!nuevaTarea.trim() || !evento) return;
    await tareasStore.add({
      descripcion: nuevaTarea.trim(),
      completada: false,
      fechaLimite: evento.fecha,
      origen: { tipo: 'reunion', refId: evento.id, titulo: evento.titulo },
    });
    setNuevaTarea('');
    Alert.alert('Tarea agregada', 'Se añadió al panel de Tareas.');
  };

  if (!evento) return <SafeAreaView style={styles.safe}><Text style={{ padding: 20 }}>Cargando...</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{evento.titulo}</Text>
          <Text style={styles.headerSub}>{evento.fecha} {evento.hora || ''}</Text>
        </View>
        <TouchableOpacity onPress={eliminarEvento} style={styles.backBtn} testID="evento-delete-btn">
          <Ionicons name="trash" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}>
        {!!evento.descripcion && (
          <Card style={{ marginBottom: spacing.md }}>
            <Text style={styles.label}>Descripción</Text>
            <Text style={styles.body}>{evento.descripcion}</Text>
          </Card>
        )}

        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={styles.label}>📝 Apuntes</Text>
            <TouchableOpacity onPress={() => setVoiceOpen(true)} style={styles.micBtn} testID="apuntes-mic">
              <Ionicons name="mic" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.textArea}
            value={apuntes}
            onChangeText={setApuntes}
            placeholder="Escribe los apuntes de la reunión aquí..."
            placeholderTextColor={colors.gray}
            multiline
            testID="apuntes-input"
          />
          <TouchableOpacity style={styles.saveBtn} onPress={guardarApuntes} testID="apuntes-save-btn">
            <Ionicons name="save" size={18} color="#fff" />
            <Text style={styles.saveBtnText}>Guardar apuntes</Text>
          </TouchableOpacity>
        </Card>

        <Card style={{ marginTop: spacing.md }}>
          <Text style={styles.label}>✅ Tareas derivadas</Text>
          <Text style={[styles.body, { color: colors.textSecondary, fontSize: 13 }]}>
            Tareas creadas aquí se agregan al panel de Tareas.
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={nuevaTarea}
              onChangeText={setNuevaTarea}
              placeholder="Ej. Enviar reporte al director"
              placeholderTextColor={colors.gray}
            />
            <TouchableOpacity style={styles.addTareaBtn} onPress={agregarTarea} testID="reunion-add-tarea-btn">
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </Card>
      </ScrollView>

      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => setApuntes(prev => prev ? `${prev}\n${t}` : t)}
        title="Dictar apuntes"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6 },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  micBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  textArea: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 15, minHeight: 200, textAlignVertical: 'top', backgroundColor: '#fff', color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  saveBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.green },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  addTareaBtn: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
