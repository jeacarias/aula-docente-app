import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, spacing, ATTENDANCE_STATES } from '../../src/theme';
import { Card } from '../../src/components/UI';
import { asistenciasStore, cursosStore, Curso, Asistencia } from '../../src/utils/storage';

export default function ReporteScreen() {
  const router = useRouter();
  const { cursoId } = useLocalSearchParams<{ cursoId: string }>();
  const [curso, setCurso] = useState<Curso | null>(null);
  const [asistencias, setAsistencias] = useState<Asistencia[]>([]);

  const load = useCallback(async () => {
    setCurso(await cursosStore.byId(cursoId as string));
    setAsistencias(await asistenciasStore.byCurso(cursoId as string));
  }, [cursoId]);

  useEffect(() => { load(); }, [load]);

  const resumen = useMemo(() => {
    if (!curso) return [];
    return curso.estudiantes.map(e => {
      const counts: Record<string, number> = { presente: 0, falla: 0, retardo: 0, uniforme: 0, evasion: 0, disciplina: 0 };
      asistencias.forEach(a => {
        const reg = a.registros.find(r => r.estudianteId === e.id);
        if (reg) reg.estados.forEach(s => { counts[s] = (counts[s] || 0) + 1; });
      });
      return { estudiante: e, counts, totalClases: asistencias.length };
    });
  }, [curso, asistencias]);

  const totales = useMemo(() => {
    const t: Record<string, number> = { presente: 0, falla: 0, retardo: 0, uniforme: 0, evasion: 0, disciplina: 0 };
    resumen.forEach(r => Object.keys(t).forEach(k => { t[k] += r.counts[k] || 0; }));
    return t;
  }, [resumen]);

  if (!curso) return <SafeAreaView style={styles.safe}><Text style={{ padding: 20 }}>Cargando...</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Reporte · {curso.nombre}</Text>
          <Text style={styles.headerSub}>{asistencias.length} clases registradas</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}>
        <Card>
          <Text style={styles.title}>Totales del curso</Text>
          <View style={styles.totalsGrid}>
            {ATTENDANCE_STATES.map(s => (
              <View key={s.key} style={[styles.totalBox, { backgroundColor: s.bg }]}>
                <Ionicons name={s.icon as any} size={20} color={s.color} />
                <Text style={[styles.totalNum, { color: s.color }]}>{totales[s.key] || 0}</Text>
                <Text style={[styles.totalLabel, { color: s.color }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Text style={[styles.title, { marginTop: spacing.lg }]}>Por estudiante</Text>
        {resumen.length === 0 && <Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>Sin datos</Text>}
        {resumen.map(({ estudiante, counts, totalClases }) => {
          const presente = counts.presente || 0;
          const porcentaje = totalClases > 0 ? Math.round((presente / totalClases) * 100) : 0;
          return (
            <Card key={estudiante.id} style={{ marginTop: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.numBox}><Text style={styles.numText}>{estudiante.numeroLista}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.estName}>{estudiante.nombre}</Text>
                  <Text style={styles.estSub}>Asistencia: {porcentaje}% ({presente}/{totalClases})</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {ATTENDANCE_STATES.filter(s => s.key !== 'presente').map(s => (
                  <View key={s.key} style={[styles.miniChip, { backgroundColor: s.bg }]}>
                    <Ionicons name={s.icon as any} size={11} color={s.color} />
                    <Text style={[styles.miniChipText, { color: s.color }]}>
                      {s.label}: {counts[s.key] || 0}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 10 },
  totalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  totalBox: { flexGrow: 1, minWidth: '30%', padding: 10, borderRadius: radius.md, alignItems: 'center', gap: 2 },
  totalNum: { fontSize: 22, fontWeight: '800' },
  totalLabel: { fontSize: 10, fontWeight: '700' },
  numBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '800' },
  estName: { fontSize: 15, fontWeight: '700', color: colors.text },
  estSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  miniChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  miniChipText: { fontSize: 10, fontWeight: '700' },
});
