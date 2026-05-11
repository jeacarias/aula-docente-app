import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useFocusEffect } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Header, EmptyState } from '../../src/components/UI';
import MicButton from '../../src/components/MicButton';
import VoiceModal from '../../src/components/VoiceModal';
import { tareasStore, Tarea } from '../../src/utils/storage';
import { scheduleReminder } from '../../src/utils/notifications';

export default function TareasScreen() {
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [filtro, setFiltro] = useState<'todas' | 'pendientes' | 'completadas'>('pendientes');
  const [open, setOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [form, setForm] = useState<{ descripcion: string; fechaLimite: string }>({ descripcion: '', fechaLimite: '' });

  const load = useCallback(async () => setTareas(await tareasStore.list()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtradas = useMemo(() => {
    const arr = tareas.filter(t => filtro === 'todas' ? true : filtro === 'pendientes' ? !t.completada : t.completada);
    return arr.sort((a, b) => {
      if (a.completada !== b.completada) return a.completada ? 1 : -1;
      return (a.fechaLimite || '').localeCompare(b.fechaLimite || '');
    });
  }, [tareas, filtro]);

  const stats = useMemo(() => ({
    pendientes: tareas.filter(t => !t.completada).length,
    completadas: tareas.filter(t => t.completada).length,
  }), [tareas]);

  const toggle = async (id: string) => { await tareasStore.toggle(id); load(); };
  const remove = (id: string) => {
    Alert.alert('Eliminar tarea', '¿Confirmar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await tareasStore.remove(id); load(); } },
    ]);
  };

  const guardar = async () => {
    if (!form.descripcion.trim()) return;
    await tareasStore.add({
      descripcion: form.descripcion.trim(),
      fechaLimite: form.fechaLimite || undefined,
      completada: false,
      origen: { tipo: 'manual' },
    });
    if (form.fechaLimite) {
      const when = new Date(form.fechaLimite + 'T08:00:00').toISOString();
      await scheduleReminder('Recordatorio de tarea', form.descripcion, when).catch(() => {});
    }
    setForm({ descripcion: '', fechaLimite: '' });
    setOpen(false);
    load();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Tareas"
        subtitle={`${stats.pendientes} pendientes · ${stats.completadas} completadas`}
      />

      <View style={styles.filters}>
        {(['pendientes', 'todas', 'completadas'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, filtro === f && styles.filterBtnActive]}
            onPress={() => setFiltro(f)}
            testID={`filter-${f}`}
          >
            <Text style={[styles.filterText, filtro === f && { color: '#fff' }]}>
              {f === 'pendientes' ? 'Pendientes' : f === 'todas' ? 'Todas' : 'Completadas'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.md, paddingBottom: 140 }}>
        <TouchableOpacity style={styles.addCard} onPress={() => setOpen(true)} testID="add-tarea-btn">
          <Ionicons name="add-circle" size={26} color={colors.primary} />
          <Text style={styles.addText}>Nueva tarea</Text>
        </TouchableOpacity>

        {filtradas.length === 0 && (
          <EmptyState
            icon={<Ionicons name="checkmark-done-circle-outline" size={48} color={colors.gray} />}
            title={filtro === 'completadas' ? 'No has completado tareas aún' : '¡Sin tareas pendientes!'}
            subtitle="Agrega una tarea con el botón de arriba o desde una clase/reunión."
          />
        )}

        {filtradas.map(t => (
          <View key={t.id} style={[styles.tareaCard, t.completada && { opacity: 0.6 }]} testID={`tarea-${t.id}`}>
            <TouchableOpacity onPress={() => toggle(t.id)} style={styles.checkBox} testID={`tarea-check-${t.id}`}>
              <Ionicons
                name={t.completada ? 'checkbox' : 'square-outline'}
                size={26}
                color={t.completada ? colors.green : colors.primary}
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.tareaText, t.completada && { textDecorationLine: 'line-through' }]}>
                {t.descripcion}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                {t.fechaLimite && (
                  <View style={[styles.chip, { backgroundColor: colors.yellowLight }]}>
                    <Ionicons name="calendar" size={11} color={colors.yellow} />
                    <Text style={[styles.chipText, { color: colors.yellow }]}>{t.fechaLimite}</Text>
                  </View>
                )}
                {t.origen?.tipo && (
                  <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.chipText, { color: colors.textSecondary }]}>
                      {t.origen.tipo === 'manual' ? 'Manual' : t.origen.tipo === 'clase' ? `Clase: ${t.origen.titulo || ''}` : 'Reunión'}
                    </Text>
                  </View>
                )}
              </View>
            </View>
            <TouchableOpacity onPress={() => remove(t.id)} style={{ padding: 6 }} testID={`tarea-delete-${t.id}`}>
              <Ionicons name="trash-outline" size={18} color={colors.red} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <MicButton onPress={() => setVoiceOpen(true)} />
      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => { setForm(f => ({ ...f, descripcion: t })); setOpen(true); }}
        title="Dictar tarea"
      />

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Nueva tarea</Text>
            <Text style={styles.label}>Descripción</Text>
            <TextInput
              value={form.descripcion} onChangeText={v => setForm(f => ({ ...f, descripcion: v }))}
              placeholder="Ej. Calificar evaluaciones de 8°" placeholderTextColor={colors.gray}
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]} multiline autoFocus
              testID="tarea-descripcion-input"
            />
            <Text style={styles.label}>Fecha límite (opcional, YYYY-MM-DD)</Text>
            <TextInput
              value={form.fechaLimite} onChangeText={v => setForm(f => ({ ...f, fechaLimite: v }))}
              placeholder="2026-03-15" placeholderTextColor={colors.gray}
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setOpen(false)}>
                <Text style={styles.btnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={guardar} testID="tarea-save-btn">
                <Text style={styles.btnPrimaryText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  filters: { flexDirection: 'row', padding: spacing.md, gap: spacing.sm, backgroundColor: '#fff' },
  filterBtn: { flex: 1, padding: 10, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, alignItems: 'center' },
  filterBtnActive: { backgroundColor: colors.primary },
  filterText: { fontWeight: '600', color: colors.text, fontSize: 13 },
  addCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.md, borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed', marginBottom: spacing.md },
  addText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  tareaCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: '#fff', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm },
  checkBox: { padding: 2 },
  tareaText: { fontSize: 15, color: colors.text, fontWeight: '500' },
  chip: { flexDirection: 'row', gap: 4, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  chipText: { fontSize: 11, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.lg, paddingBottom: spacing.xl },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: spacing.sm, color: colors.text },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.md, marginBottom: 6, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surfaceAlt },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
});
