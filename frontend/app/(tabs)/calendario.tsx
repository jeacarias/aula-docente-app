import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Header } from '../../src/components/UI';
import MicButton from '../../src/components/MicButton';
import VoiceModal from '../../src/components/VoiceModal';
import { eventosStore, Evento, tareasStore } from '../../src/utils/storage';
import { scheduleReminder } from '../../src/utils/notifications';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function fmtFecha(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CalendarioScreen() {
  const router = useRouter();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(fmtFecha(today));
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [voiceTarget, setVoiceTarget] = useState<null | 'titulo' | 'descripcion'>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [form, setForm] = useState<{ titulo: string; tipo: Evento['tipo']; hora: string; descripcion: string }>({
    titulo: '', tipo: 'reunion', hora: '08:00', descripcion: '',
  });

  const load = useCallback(async () => {
    setEventos(await eventosStore.list());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const firstDay = new Date(year, month, 1);
  let startWeekday = firstDay.getDay() - 1; // L=0
  if (startWeekday < 0) startWeekday = 6;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const eventosDelMes = eventos.filter(e => {
    const [y, m] = e.fecha.split('-').map(Number);
    return y === year && m === month + 1;
  });
  const eventosFecha = (fecha: string) => eventos.filter(e => e.fecha === fecha);
  const eventosDelDia = eventosFecha(selected);

  const cambiarMes = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const guardarEvento = async () => {
    if (!form.titulo.trim()) return;
    const ev = await eventosStore.add({
      fecha: selected, hora: form.hora, tipo: form.tipo,
      titulo: form.titulo.trim(), descripcion: form.descripcion.trim() || undefined,
    });
    // Programar notificación si es a futuro
    if (Platform.OS !== 'web') {
      const [h, mi] = form.hora.split(':').map(Number);
      const [y, mo, da] = selected.split('-').map(Number);
      const when = new Date(y, mo - 1, da, h - 1, mi).toISOString();
      await scheduleReminder(`Próximo: ${form.titulo}`, form.descripcion || 'Evento programado', when).catch(() => {});
    }
    setModalOpen(false);
    setForm({ titulo: '', tipo: 'reunion', hora: '08:00', descripcion: '' });
    load();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Calendario"
        subtitle={`${MESES[month]} ${year}`}
        right={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => cambiarMes(-1)} style={styles.iconBtn} testID="cal-prev">
              <Ionicons name="chevron-back" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => cambiarMes(1)} style={styles.iconBtn} testID="cal-next">
              <Ionicons name="chevron-forward" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.md, paddingBottom: 140 }}>
        <View style={styles.weekRow}>
          {DIAS.map(d => <Text key={d} style={styles.weekDay}>{d}</Text>)}
        </View>
        <View style={styles.grid}>
          {cells.map((d, i) => {
            if (d === null) return <View key={i} style={styles.cellEmpty} />;
            const fecha = fmtFecha(new Date(year, month, d));
            const hasEv = eventosFecha(fecha).length > 0;
            const isSelected = fecha === selected;
            const isToday = fecha === fmtFecha(today);
            return (
              <TouchableOpacity
                key={i}
                style={[styles.cell, isSelected && styles.cellSelected, isToday && !isSelected && styles.cellToday]}
                onPress={() => setSelected(fecha)}
                testID={`cal-day-${d}`}
              >
                <Text style={[styles.cellText, isSelected && styles.cellTextSelected]}>{d}</Text>
                {hasEv && <View style={[styles.dot, isSelected && { backgroundColor: '#fff' }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg }}>
          <Text style={styles.sectionTitle}>Eventos {selected}</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)} testID="add-evento-btn">
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Agregar</Text>
          </TouchableOpacity>
        </View>

        {eventosDelDia.length === 0 && (
          <Text style={styles.emptyText}>Sin eventos. Toca "Agregar" para crear una reunión.</Text>
        )}
        {eventosDelDia.map(ev => (
          <TouchableOpacity
            key={ev.id}
            style={styles.evCard}
            onPress={() => router.push({ pathname: '/reunion/[id]', params: { id: ev.id } })}
            testID={`evento-${ev.id}`}
          >
            <View style={[styles.evDot, { backgroundColor: ev.tipo === 'reunion' ? colors.primary : ev.tipo === 'clase' ? colors.green : colors.yellow }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.evTitle}>{ev.titulo}</Text>
              <Text style={styles.evSub}>
                {ev.hora || ''} · {ev.tipo === 'reunion' ? 'Reunión' : ev.tipo === 'clase' ? 'Clase' : 'Evento'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.gray} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <MicButton onPress={() => { setVoiceTarget('titulo'); setVoiceOpen(true); setModalOpen(true); }} />
      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => {
          if (voiceTarget === 'descripcion') setForm(f => ({ ...f, descripcion: f.descripcion ? `${f.descripcion} ${t}` : t }));
          else setForm(f => ({ ...f, titulo: t }));
        }}
        title="Dictar evento"
      />

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nuevo evento · {selected}</Text>
            <Text style={styles.label}>Título</Text>
            <TextInput
              value={form.titulo} onChangeText={(v) => setForm(f => ({ ...f, titulo: v }))}
              placeholder="Ej. Reunión con padres" placeholderTextColor={colors.gray}
              style={styles.input} testID="evento-titulo-input"
            />
            <Text style={styles.label}>Tipo</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['reunion', 'evento', 'clase'] as const).map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.tipoBtn, form.tipo === t && styles.tipoBtnActive]}
                  onPress={() => setForm(f => ({ ...f, tipo: t }))}
                >
                  <Text style={[styles.tipoText, form.tipo === t && { color: '#fff' }]}>
                    {t === 'reunion' ? 'Reunión' : t === 'clase' ? 'Clase' : 'Evento'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Hora</Text>
            <TextInput
              value={form.hora} onChangeText={(v) => setForm(f => ({ ...f, hora: v }))}
              placeholder="HH:MM" placeholderTextColor={colors.gray}
              style={styles.input}
            />
            <Text style={styles.label}>Descripción</Text>
            <TextInput
              value={form.descripcion} onChangeText={(v) => setForm(f => ({ ...f, descripcion: v }))}
              placeholder="Opcional" placeholderTextColor={colors.gray}
              style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]} multiline
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setModalOpen(false)}>
                <Text style={styles.btnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={guardarEvento} testID="evento-save-btn">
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
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row' },
  weekDay: { flex: 1, textAlign: 'center', color: colors.textSecondary, fontWeight: '700', fontSize: 12, paddingVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  cellEmpty: { width: `${100 / 7}%`, aspectRatio: 1 },
  cellSelected: { backgroundColor: colors.primary },
  cellToday: { borderWidth: 2, borderColor: colors.yellow },
  cellText: { fontSize: 15, color: colors.text, fontWeight: '600' },
  cellTextSelected: { color: '#fff' },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  emptyText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.md, fontStyle: 'italic' },
  evCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: '#fff', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginTop: spacing.sm },
  evDot: { width: 4, height: 36, borderRadius: 2 },
  evTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  evSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.lg, paddingBottom: spacing.xl },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: spacing.md, color: colors.text },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.md, marginBottom: 6, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  tipoBtn: { flex: 1, padding: 10, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center' },
  tipoBtnActive: { backgroundColor: colors.primary },
  tipoText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surfaceAlt },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
});
