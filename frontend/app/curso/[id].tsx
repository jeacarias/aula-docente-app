import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Card, EmptyState } from '../../src/components/UI';
import VoiceModal from '../../src/components/VoiceModal';
import { cursosStore, Curso, uid } from '../../src/utils/storage';
import { parseStudentsCSV, studentsToCSV, PLANTILLA_CSV } from '../../src/utils/csv';
import { pickFile, shareTextFile } from '../../src/utils/files';

export default function CursoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [curso, setCurso] = useState<Curso | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nombre: '', numero: '' });
  const [voiceOpen, setVoiceOpen] = useState(false);

  const load = useCallback(async () => {
    const c = await cursosStore.byId(id as string);
    setCurso(c);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addEstudiante = async () => {
    if (!form.nombre.trim()) return;
    const num = parseInt(form.numero, 10) || (curso?.estudiantes.length || 0) + 1;
    await cursosStore.addEstudiante(id as string, form.nombre.trim(), num);
    setForm({ nombre: '', numero: '' });
    setOpen(false);
    load();
  };

  const eliminarEstudiante = (estudianteId: string, nombre: string) => {
    Alert.alert(
      'Eliminar estudiante',
      `¿Estás segura de que deseas eliminar a ${nombre}? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await cursosStore.removeEstudiante(id as string, estudianteId);
            load();
          },
        },
      ]
    );
  };

  const descargarPlantilla = async () => {
    await shareTextFile('\uFEFF' + PLANTILLA_CSV, `Plantilla estudiantes ${curso?.nombre || ''}.csv`, 'text/csv');
  };

  const doImport = async (rows: { numero: number; apellidos: string; nombres: string }[], replace: boolean) => {
    const c = await cursosStore.byId(id as string);
    if (!c) return;
    const newStudents = rows.map(r => ({
      id: uid(),
      nombre: [r.apellidos, r.nombres].filter(Boolean).join(', ').trim() || r.nombres || r.apellidos,
      numeroLista: r.numero,
    }));
    const merged = replace ? newStudents : [...c.estudiantes, ...newStudents];
    merged.sort((a, b) => a.numeroLista - b.numeroLista);
    await cursosStore.update(id as string, { estudiantes: merged });
    Alert.alert('✅ Importados', `${rows.length} estudiantes ${replace ? 'reemplazaron la lista' : 'agregados'}.`);
    load();
  };

  const importarCSV = async () => {
    try {
      const file = await pickFile(['text/csv', '.csv', 'text/comma-separated-values', '*/*']);
      if (!file) return;
      const { rows, errors } = parseStudentsCSV(file.text);
      if (rows.length === 0) {
        Alert.alert('CSV vacío', errors.join('\n') || 'No se encontraron estudiantes en el archivo.');
        return;
      }
      Alert.alert(
        'Importar estudiantes',
        `Se encontraron ${rows.length} estudiantes${errors.length ? `\n(${errors.length} filas con errores)` : ''}.\n\n¿Cómo quieres importar?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Reemplazar todos', style: 'destructive', onPress: () => doImport(rows, true) },
          { text: 'Agregar a la lista', onPress: () => doImport(rows, false) },
        ]
      );
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo leer el CSV: ' + (e?.message || ''));
    }
  };

  const exportarCSV = async () => {
    if (!curso || curso.estudiantes.length === 0) {
      Alert.alert('Sin estudiantes', 'No hay estudiantes para exportar.');
      return;
    }
    const csv = studentsToCSV(curso.estudiantes);
    await shareTextFile('\uFEFF' + csv, `Estudiantes ${curso.nombre}.csv`, 'text/csv');
  };


  if (!curso) return <SafeAreaView style={styles.safe}><Text style={{ padding: 20 }}>Cargando...</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Curso {curso.nombre}</Text>
          <Text style={styles.headerSub}>{curso.estudiantes.length} estudiantes</Text>
        </View>
        <TouchableOpacity onPress={() => setOpen(true)} style={styles.backBtn} testID="add-estudiante-btn">
          <Ionicons name="person-add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actBtn, { backgroundColor: colors.green }]}
          onPress={() => router.push({ pathname: '/asistencia/[cursoId]', params: { cursoId: id as string } })}
          testID="goto-asistencia-btn"
        >
          <Ionicons name="checkbox" size={18} color="#fff" />
          <Text style={styles.actText}>Pasar lista</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actBtn, { backgroundColor: colors.yellow }]}
          onPress={() => router.push({ pathname: '/reporte/[cursoId]', params: { cursoId: id as string } })}
          testID="goto-reporte-btn"
        >
          <Ionicons name="bar-chart" size={18} color="#fff" />
          <Text style={styles.actText}>Ver reporte</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.csvBar}>
        <TouchableOpacity style={[styles.csvBtn, { backgroundColor: colors.primary }]} onPress={importarCSV} testID="csv-import-btn">
          <Ionicons name="cloud-download" size={14} color="#fff" style={{ transform: [{ rotate: '180deg' }] }} />
          <Text style={styles.csvBtnText}>Importar CSV</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.csvBtn, { backgroundColor: colors.surfaceAlt }]} onPress={descargarPlantilla} testID="csv-template-btn">
          <Ionicons name="document-text" size={14} color={colors.text} />
          <Text style={[styles.csvBtnText, { color: colors.text }]}>Plantilla</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.csvBtn, { backgroundColor: colors.surfaceAlt }]} onPress={exportarCSV} testID="csv-export-btn">
          <Ionicons name="cloud-download" size={14} color={colors.text} />
          <Text style={[styles.csvBtnText, { color: colors.text }]}>Exportar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}>
        {curso.estudiantes.length === 0 && (
          <EmptyState
            icon={<Ionicons name="person-add-outline" size={48} color={colors.gray} />}
            title="Sin estudiantes"
            subtitle='Toca el botón "+" arriba para agregar.'
          />
        )}
        {curso.estudiantes.map(e => (
          <TouchableOpacity
            key={e.id}
            onPress={() => router.push({ pathname: '/reporte-estudiante/[cursoId]/[estudianteId]', params: { cursoId: id as string, estudianteId: e.id } })}
            activeOpacity={0.7}
            testID={`student-row-${e.id}`}
          >
            <Card style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.numBox}><Text style={styles.numText}>{e.numeroLista}</Text></View>
                <Text style={{ flex: 1, fontSize: 16, color: colors.text, fontWeight: '600' }}>{e.nombre}</Text>
                <Ionicons name="bar-chart" size={16} color={colors.primary} />
                <TouchableOpacity
                  style={styles.delBtn}
                  onPress={() => eliminarEstudiante(e.id, e.nombre)}
                  testID={`delete-est-${e.id}`}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.red} />
                </TouchableOpacity>
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => setForm(f => ({ ...f, nombre: t }))}
        title="Dictar nombre"
      />

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Agregar estudiante</Text>
            <Text style={styles.label}>Número de lista</Text>
            <TextInput
              value={form.numero} onChangeText={v => setForm(f => ({ ...f, numero: v }))}
              keyboardType="number-pad" placeholder={`${curso.estudiantes.length + 1}`} placeholderTextColor={colors.gray}
              style={styles.input} testID="estudiante-numero-input"
            />
            <Text style={styles.label}>Nombre completo</Text>
            <View style={{ position: 'relative' }}>
              <TextInput
                value={form.nombre} onChangeText={v => setForm(f => ({ ...f, nombre: v }))}
                placeholder="Ej. María Pérez" placeholderTextColor={colors.gray}
                style={[styles.input, { paddingRight: 44 }]}
                testID="estudiante-nombre-input"
              />
              <TouchableOpacity style={styles.micField} onPress={() => setVoiceOpen(true)}>
                <Ionicons name="mic" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setOpen(false)}>
                <Text style={styles.btnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={addEstudiante} testID="estudiante-save-btn">
                <Text style={styles.btnPrimaryText}>Agregar</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  actions: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, backgroundColor: '#fff' },
  csvBar: { flexDirection: 'row', gap: 6, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, backgroundColor: '#fff' },
  csvBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 8, borderRadius: radius.md },
  csvBtnText: { color: '#fff', fontWeight: '700', fontSize: 11 },
  actBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, borderRadius: radius.md },
  actText: { color: '#fff', fontWeight: '700' },
  numBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '800' },
  delBtn: { padding: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg },
  modal: { backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.md, marginBottom: 6, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 16, color: colors.text, backgroundColor: '#fff' },
  micField: { position: 'absolute', right: 8, top: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surfaceAlt },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
});
