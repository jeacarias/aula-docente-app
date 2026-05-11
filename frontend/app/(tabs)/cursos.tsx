import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Header, Card, EmptyState } from '../../src/components/UI';
import MicButton from '../../src/components/MicButton';
import VoiceModal from '../../src/components/VoiceModal';
import { cursosStore, Curso } from '../../src/utils/storage';

export default function CursosScreen() {
  const router = useRouter();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [open, setOpen] = useState(false);
  const [nombre, setNombre] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);

  const load = useCallback(async () => setCursos(await cursosStore.list()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleAdd = async () => {
    if (!nombre.trim()) return;
    await cursosStore.add(nombre.trim());
    setNombre('');
    setOpen(false);
    load();
  };

  const handleDelete = (c: Curso) => {
    Alert.alert('Eliminar curso', `¿Eliminar el curso ${c.nombre} y todos sus estudiantes?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await cursosStore.remove(c.id); load(); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Cursos" subtitle={`${cursos.length} cursos activos`} />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.md, paddingBottom: 140 }}>
        <TouchableOpacity style={styles.addCard} onPress={() => setOpen(true)} testID="add-curso-btn">
          <Ionicons name="add-circle" size={26} color={colors.primary} />
          <Text style={styles.addText}>Nuevo curso</Text>
        </TouchableOpacity>

        {cursos.length === 0 && (
          <EmptyState
            icon={<Ionicons name="people-outline" size={48} color={colors.gray} />}
            title="No tienes cursos"
            subtitle="Crea un curso (Ej. 701, 802) para gestionar estudiantes y pasar lista."
          />
        )}

        {cursos.map(c => (
          <Card key={c.id} style={{ marginTop: spacing.md }}>
            <View style={styles.row}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{c.nombre}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Grado {c.nombre}</Text>
                <Text style={styles.sub}>{c.estudiantes.length} estudiantes</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(c)} style={{ padding: 6 }} testID={`curso-delete-${c.id}`}>
                <Ionicons name="trash-outline" size={20} color={colors.red} />
              </TouchableOpacity>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push({ pathname: '/curso/[id]', params: { id: c.id } })}
                testID={`curso-students-${c.id}`}
              >
                <Ionicons name="people" size={16} color="#fff" />
                <Text style={styles.actText}>Estudiantes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actBtn, { backgroundColor: colors.green }]}
                onPress={() => router.push({ pathname: '/asistencia/[cursoId]', params: { cursoId: c.id } })}
                testID={`curso-attendance-${c.id}`}
              >
                <Ionicons name="checkbox" size={16} color="#fff" />
                <Text style={styles.actText}>Pasar lista</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actBtn, { backgroundColor: colors.yellow }]}
                onPress={() => router.push({ pathname: '/reporte/[cursoId]', params: { cursoId: c.id } })}
                testID={`curso-report-${c.id}`}
              >
                <Ionicons name="bar-chart" size={16} color="#fff" />
                <Text style={styles.actText}>Reporte</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))}
      </ScrollView>

      <MicButton onPress={() => setVoiceOpen(true)} />
      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => { setNombre(t); setOpen(true); }}
        title="Dictar nombre de curso"
      />

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Nuevo curso</Text>
            <TextInput
              value={nombre} onChangeText={setNombre} autoFocus
              placeholder="Ej. 701" placeholderTextColor={colors.gray}
              style={styles.input} testID="curso-nombre-input"
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setOpen(false)}>
                <Text style={styles.btnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleAdd} testID="curso-save-btn">
                <Text style={styles.btnPrimaryText}>Crear</Text>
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
  addCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed',
  },
  addText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontWeight: '800', fontSize: 18 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 6, marginTop: spacing.md },
  actBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 10, borderRadius: radius.md },
  actText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg },
  modal: { backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: spacing.md, color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 16, color: colors.text, backgroundColor: '#fff' },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surfaceAlt },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
});
