import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  colors, radius, spacing,
  ATTENDANCE_STATES,
  ASISTENCIA_PRIMARIA, OBSERVACIONES, OBSERVACIONES_COMPATIBLES,
  AsistenciaPrimaria, Observacion,
} from '../../src/theme';
import { asistenciasStore, cursosStore, Curso, AsistenciaRegistro } from '../../src/utils/storage';

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const PRIMARIAS_META = ATTENDANCE_STATES.filter(s => (ASISTENCIA_PRIMARIA as readonly string[]).includes(s.key));
const OBSERV_META = ATTENDANCE_STATES.filter(s => (OBSERVACIONES as readonly string[]).includes(s.key));

type RegistroState = { primaria: AsistenciaPrimaria; observaciones: Observacion[] };

function normalizar(estados: string[]): RegistroState {
  const p = (ASISTENCIA_PRIMARIA as readonly string[]).find(k => estados.includes(k)) as AsistenciaPrimaria | undefined;
  const primaria: AsistenciaPrimaria = p || 'presente';
  const compat = OBSERVACIONES_COMPATIBLES[primaria];
  const observaciones = (OBSERVACIONES as readonly string[]).filter(o => estados.includes(o) && compat.includes(o as Observacion)) as Observacion[];
  return { primaria, observaciones };
}

export default function AsistenciaScreen() {
  const router = useRouter();
  const { cursoId } = useLocalSearchParams<{ cursoId: string }>();
  const [curso, setCurso] = useState<Curso | null>(null);
  const [fecha, setFecha] = useState(todayISO());
  const [registros, setRegistros] = useState<Record<string, RegistroState>>({});

  const load = useCallback(async () => {
    const c = await cursosStore.byId(cursoId as string);
    setCurso(c);
    const prev = await asistenciasStore.byCursoFecha(cursoId as string, fecha);
    const map: Record<string, RegistroState> = {};
    if (prev) {
      prev.registros.forEach(r => { map[r.estudianteId] = normalizar(r.estados); });
    } else {
      c?.estudiantes.forEach(e => { map[e.id] = { primaria: 'presente', observaciones: [] }; });
    }
    setRegistros(map);
  }, [cursoId, fecha]);

  useEffect(() => { load(); }, [load]);

  const setPrimaria = (estId: string, primaria: AsistenciaPrimaria) => {
    setRegistros(prev => {
      const compat = OBSERVACIONES_COMPATIBLES[primaria];
      const obsFiltradas = (prev[estId]?.observaciones || []).filter(o => compat.includes(o));
      return { ...prev, [estId]: { primaria, observaciones: obsFiltradas } };
    });
  };

  const toggleObservacion = (estId: string, obs: Observacion) => {
    setRegistros(prev => {
      const cur = prev[estId];
      if (!cur) return prev;
      const compat = OBSERVACIONES_COMPATIBLES[cur.primaria];
      if (!compat.includes(obs)) return prev; // no permitido
      const has = cur.observaciones.includes(obs);
      const nuevas = has ? cur.observaciones.filter(o => o !== obs) : [...cur.observaciones, obs];
      return { ...prev, [estId]: { ...cur, observaciones: nuevas } };
    });
  };

  const marcarTodos = (primaria: AsistenciaPrimaria) => {
    if (!curso) return;
    const next: Record<string, RegistroState> = {};
    curso.estudiantes.forEach(e => { next[e.id] = { primaria, observaciones: [] }; });
    setRegistros(next);
  };

  const guardar = async () => {
    if (!curso) return;
    const lista: AsistenciaRegistro[] = curso.estudiantes.map(e => {
      const r = registros[e.id] || { primaria: 'presente', observaciones: [] };
      return {
        estudianteId: e.id,
        estados: [r.primaria, ...r.observaciones],
      };
    });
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
            {PRIMARIAS_META.map(s => (
              <TouchableOpacity
                key={s.key}
                style={[styles.massChip, { backgroundColor: s.bg, borderColor: s.color }]}
                onPress={() => marcarTodos(s.key as AsistenciaPrimaria)}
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
          const reg = registros[e.id] || { primaria: 'presente', observaciones: [] };
          const meta = PRIMARIAS_META.find(p => p.key === reg.primaria);
          const obsPermitidas = OBSERVACIONES_COMPATIBLES[reg.primaria];
          return (
            <View key={e.id} style={styles.estudianteCard} testID={`est-row-${e.id}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.numBox}><Text style={styles.numText}>{e.numeroLista}</Text></View>
                <Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>{e.nombre}</Text>
                {meta && (
                  <View style={[styles.tag, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.tagText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                )}
              </View>

              {/* Categoría 1: Asistencia (exclusivos) */}
              <Text style={styles.catLabel}>Asistencia</Text>
              <View style={styles.row}>
                {PRIMARIAS_META.map(s => {
                  const active = reg.primaria === s.key;
                  return (
                    <TouchableOpacity
                      key={s.key}
                      style={[
                        styles.chip,
                        { backgroundColor: active ? s.color : s.bg, borderColor: s.color },
                      ]}
                      onPress={() => setPrimaria(e.id, s.key as AsistenciaPrimaria)}
                      testID={`chip-${e.id}-${s.key}`}
                    >
                      <Ionicons name={s.icon as any} size={14} color={active ? '#fff' : s.color} />
                      <Text style={[styles.chipText, { color: active ? '#fff' : s.color }]}>{s.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Categoría 2: Observaciones (solo si hay compatibles) */}
              {obsPermitidas.length > 0 && (
                <>
                  <Text style={styles.catLabel}>Observaciones</Text>
                  <View style={styles.row}>
                    {OBSERV_META.filter(o => obsPermitidas.includes(o.key as Observacion)).map(o => {
                      const active = reg.observaciones.includes(o.key as Observacion);
                      return (
                        <TouchableOpacity
                          key={o.key}
                          style={[
                            styles.chip,
                            { backgroundColor: active ? o.color : o.bg, borderColor: o.color },
                          ]}
                          onPress={() => toggleObservacion(e.id, o.key as Observacion)}
                          testID={`obs-${e.id}-${o.key}`}
                        >
                          <Ionicons name={o.icon as any} size={14} color={active ? '#fff' : o.color} />
                          <Text style={[styles.chipText, { color: active ? '#fff' : o.color }]}>{o.label}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}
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
  catLabel: { fontSize: 10, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', marginTop: 10, marginBottom: 4, letterSpacing: 0.5 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 11, fontWeight: '700' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tagText: { fontSize: 10, fontWeight: '700' },
  numBox: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '800' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  saveBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.green },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
