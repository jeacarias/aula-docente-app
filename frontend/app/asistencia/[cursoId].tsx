import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, spacing, ATTENDANCE_STATES, AttendanceStateKey } from '../../src/theme';
import { asistenciasStore, cursosStore, Curso, AsistenciaRegistro } from '../../src/utils/storage';

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function AsistenciaScreen() {
  const router = useRouter();
  const { cursoId } = useLocalSearchParams<{ cursoId: string }>();
  const [curso, setCurso] = useState<Curso | null>(null);
  const [fecha, setFecha] = useState(todayISO());
  const [registros, setRegistros] = useState<Record<string, string[]>>({});

  const load = useCallback(async () => {
    const c = await cursosStore.byId(cursoId as string);
    setCurso(c);
    const prev = await asistenciasStore.byCursoFecha(cursoId as string, fecha);
    const map: Record<string, string[]> = {};
    if (prev) prev.registros.forEach(r => { map[r.estudianteId] = r.estados; });
    else c?.estudiantes.forEach(e => { map[e.id] = ['presente']; });
    setRegistros(map);
  }, [cursoId, fecha]);

  useEffect(() => { load(); }, [load]);

  const toggleEstado = (estId: string, estado: AttendanceStateKey) => {
    setRegistros(prev => {
      const current = prev[estId] || [];
      let next: string[];
      if (estado === 'presente') {
        next = current.includes('presente') ? [] : ['presente'];
      } else {
        const without = current.filter(s => s !== 'presente');
        next = without.includes(estado) ? without.filter(s => s !== estado) : [...without, estado];
      }
      return { ...prev, [estId]: next };
    });
  };

  const guardar = async () => {
    if (!curso) return;
    const lista: AsistenciaRegistro[] = curso.estudiantes.map(e => ({
      estudianteId: e.id,
      estados: registros[e.id] && registros[e.id].length > 0 ? registros[e.id] : ['presente'],
    }));
    await asistenciasStore.upsert(cursoId as string, fecha, lista);
    Alert.alert('✅ Guardado', `Asistencia del ${fecha} guardada.`, [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  const cambiarFecha = (delta: number) => {
    const d = new Date(fecha + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    setFecha(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  };

  const marcarTodos = (estado: AttendanceStateKey) => {
    if (!curso) return;
    const next: Record<string, string[]> = {};
    curso.estudiantes.forEach(e => { next[e.id] = [estado]; });
    setRegistros(next);
  };

  if (!curso) return <SafeAreaView style={styles.safe}><Text style={{ padding: 20 }}>Cargando...</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Pasar lista · {curso.nombre}</Text>
          <Text style={styles.headerSub}>{curso.estudiantes.length} estudiantes</Text>
        </View>
        <TouchableOpacity onPress={guardar} style={[styles.backBtn, { backgroundColor: colors.green }]} testID="save-asistencia-btn">
          <Ionicons name="checkmark" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.fechaBar}>
        <TouchableOpacity onPress={() => cambiarFecha(-1)} style={styles.dateBtn}><Ionicons name="chevron-back" size={20} color={colors.text} /></TouchableOpacity>
        <Text style={styles.fechaText}>{fecha}</Text>
        <TouchableOpacity onPress={() => cambiarFecha(1)} style={styles.dateBtn}><Ionicons name="chevron-forward" size={20} color={colors.text} /></TouchableOpacity>
      </View>

      {curso.estudiantes.length > 0 && (
        <View style={styles.massBar}>
          <Text style={styles.massLabel}>Marcar todos como:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingRight: 12 }}>
            {ATTENDANCE_STATES.map(s => (
              <TouchableOpacity
                key={s.key}
                style={[styles.massChip, { backgroundColor: s.bg, borderColor: s.color }]}
                onPress={() => marcarTodos(s.key)}
                testID={`mass-${s.key}`}
              >
                <Ionicons name={s.icon as any} size={13} color={s.color} />
                <Text style={[styles.massChipText, { color: s.color }]}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        {curso.estudiantes.length === 0 && (
          <Text style={{ textAlign: 'center', color: colors.textSecondary, marginTop: 40 }}>
            Aún no hay estudiantes en este curso. Agrégalos primero.
          </Text>
        )}
        {curso.estudiantes.map(e => {
          const estados = registros[e.id] || [];
          return (
            <View key={e.id} style={styles.estudianteCard} testID={`est-row-${e.id}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.numBox}><Text style={styles.numText}>{e.numeroLista}</Text></View>
                <Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>{e.nombre}</Text>
                {estados.length > 0 && (
                  <View style={[styles.tag, { backgroundColor: ATTENDANCE_STATES.find(s => s.key === estados[0])?.bg || colors.surfaceAlt }]}>
                    <Text style={[styles.tagText, { color: ATTENDANCE_STATES.find(s => s.key === estados[0])?.color || colors.text }]}>
                      {estados.length === 1
                        ? ATTENDANCE_STATES.find(s => s.key === estados[0])?.label
                        : `${estados.length} estados`}
                    </Text>
                  </View>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 8 }}>
                {ATTENDANCE_STATES.map(s => {
                  const active = estados.includes(s.key);
                  return (
                    <TouchableOpacity
                      key={s.key}
                      style={[styles.chip, { backgroundColor: active ? s.color : s.bg, borderColor: s.color }]}
                      onPress={() => toggleEstado(e.id, s.key)}
                      testID={`chip-${e.id}-${s.key}`}
                    >
                      <Ionicons name={s.icon as any} size={14} color={active ? '#fff' : s.color} />
                      <Text style={[styles.chipText, { color: active ? '#fff' : s.color }]}>{s.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          );
        })}
      </ScrollView>

      {curso.estudiantes.length > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.saveBtn} onPress={guardar} testID="save-asistencia-footer-btn">
            <Ionicons name="save" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>Guardar asistencia</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  fechaBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: colors.border },
  massBar: { backgroundColor: '#fff', paddingHorizontal: spacing.md, paddingBottom: 10, borderBottomWidth: 1, borderColor: colors.border },
  massLabel: { fontSize: 11, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 6 },
  massChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  massChipText: { fontSize: 11, fontWeight: '700' },
  dateBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  fechaText: { fontSize: 16, fontWeight: '700', color: colors.text },
  estudianteCard: { backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  numBox: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '800' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 11, fontWeight: '700' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tagText: { fontSize: 10, fontWeight: '700' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  saveBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.green },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
