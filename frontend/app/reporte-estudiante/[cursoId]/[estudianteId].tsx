import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import { Ionicons } from '../../../src/components/Icon';
import { colors, radius, spacing, ATTENDANCE_STATES } from '../../../src/theme';
import { Card } from '../../../src/components/UI';
import { asistenciasStore, cursosStore, Curso, Asistencia } from '../../../src/utils/storage';
import { shareTextFile, shareFileUri } from '../../../src/utils/files';

export default function ReporteEstudianteScreen() {
  const router = useRouter();
  const { cursoId, estudianteId } = useLocalSearchParams<{ cursoId: string; estudianteId: string }>();
  const [curso, setCurso] = useState<Curso | null>(null);
  const [asistencias, setAsistencias] = useState<Asistencia[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setCurso(await cursosStore.byId(cursoId as string));
      setAsistencias(await asistenciasStore.byCurso(cursoId as string));
    })();
  }, [cursoId]);

  const estudiante = curso?.estudiantes.find(e => e.id === estudianteId) || null;

  const data = useMemo(() => {
    const counts: Record<string, number> = { presente: 0, falla: 0, retardo: 0, uniforme: 0, evasion: 0, disciplina: 0 };
    const detalle: { fecha: string; estados: string[] }[] = [];
    asistencias.forEach(a => {
      const reg = a.registros.find(r => r.estudianteId === estudianteId);
      if (reg) {
        reg.estados.forEach(s => { counts[s] = (counts[s] || 0) + 1; });
        detalle.push({ fecha: a.fecha, estados: reg.estados });
      }
    });
    detalle.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return { counts, detalle, total: asistencias.length };
  }, [asistencias, estudianteId]);

  const porcentajeAsistencia = data.total > 0 ? Math.round((data.counts.presente / data.total) * 100) : 0;

  const labelEstado = (k: string) => ATTENDANCE_STATES.find(s => s.key === k)?.label || k;

  const compartirPDF = async () => {
    if (!estudiante || !curso) return;
    setLoading(true);
    try {
      const ahora = new Date().toLocaleString('es-CO');
      const html = `<html><head><meta charset="utf-8"><style>
        body { font-family: -apple-system, Roboto, sans-serif; padding: 28px; color: #0F172A; }
        h1 { color: #1E3A8A; margin: 0 0 8px 0; }
        .meta { color: #64748B; font-size: 13px; margin-bottom: 24px; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }
        .box { padding: 14px; border-radius: 12px; text-align: center; }
        .lbl { font-size: 11px; text-transform: uppercase; font-weight: 700; }
        .num { font-size: 28px; font-weight: 800; }
        .green { background: #D1FAE5; color: #047857; }
        .red { background: #FEE2E2; color: #B91C1C; }
        .yellow { background: #FEF3C7; color: #92400E; }
        .gray { background: #F1F5F9; color: #475569; }
        .purple { background: #EDE9FE; color: #6D28D9; }
        .orange { background: #FFEDD5; color: #C2410C; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th, td { padding: 8px 10px; text-align: left; border-bottom: 1px solid #E2E8F0; font-size: 13px; }
        th { background: #F1F5F9; color: #1E3A8A; font-weight: 700; }
        .footer { margin-top: 24px; color: #94A3B8; font-size: 11px; text-align: center; }
        .pct { font-size: 36px; font-weight: 800; color: #10B981; }
      </style></head><body>
        <h1>${estudiante.nombre}</h1>
        <div class="meta">
          <strong>Curso:</strong> ${curso.nombre} · <strong>N° de lista:</strong> ${estudiante.numeroLista}<br/>
          <strong>Total de clases registradas:</strong> ${data.total} · <strong>Asistencia:</strong> <span class="pct">${porcentajeAsistencia}%</span><br/>
          <em>Generado el ${ahora}</em>
        </div>

        <div class="grid">
          <div class="box green"><div class="lbl">Presente</div><div class="num">${data.counts.presente || 0}</div></div>
          <div class="box red"><div class="lbl">Fallas</div><div class="num">${data.counts.falla || 0}</div></div>
          <div class="box yellow"><div class="lbl">Retardos</div><div class="num">${data.counts.retardo || 0}</div></div>
          <div class="box gray"><div class="lbl">Falla uniforme</div><div class="num">${data.counts.uniforme || 0}</div></div>
          <div class="box purple"><div class="lbl">Evasiones</div><div class="num">${data.counts.evasion || 0}</div></div>
          <div class="box orange"><div class="lbl">Falla disciplina</div><div class="num">${data.counts.disciplina || 0}</div></div>
        </div>

        <h3 style="color:#1E3A8A;margin-top:24px;">Detalle por fecha</h3>
        <table>
          <thead><tr><th>Fecha</th><th>Estado</th></tr></thead>
          <tbody>
            ${data.detalle.map(d => `<tr><td>${d.fecha}</td><td>${d.estados.map(labelEstado).join(', ')}</td></tr>`).join('') || '<tr><td colspan="2" style="text-align:center;color:#94A3B8;">Sin registros</td></tr>'}
          </tbody>
        </table>

        <div class="footer">Aula Docente · Reporte individual de asistencia</div>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const nombre = `Reporte ${curso.nombre} ${estudiante.nombre.replace(/[\/\\:*?"<>|]/g, ' ').trim()} ${new Date().toISOString().slice(0, 10)}.pdf`;
      await shareFileUri(uri, nombre, 'application/pdf');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo generar el PDF');
    } finally { setLoading(false); }
  };

  const compartirCSV = async () => {
    if (!estudiante || !curso) return;
    setLoading(true);
    try {
      const head = 'Fecha,Estado\n';
      const rows = data.detalle.map(d => `${d.fecha},"${d.estados.map(labelEstado).join('; ')}"`).join('\n');
      const resumen =
        `Reporte individual de asistencia\n` +
        `Estudiante,${estudiante.nombre}\n` +
        `Curso,${curso.nombre}\n` +
        `N° lista,${estudiante.numeroLista}\n` +
        `Total clases,${data.total}\n` +
        `Presente,${data.counts.presente || 0}\n` +
        `Fallas,${data.counts.falla || 0}\n` +
        `Retardos,${data.counts.retardo || 0}\n` +
        `Falla uniforme,${data.counts.uniforme || 0}\n` +
        `Evasiones,${data.counts.evasion || 0}\n` +
        `Falla disciplina,${data.counts.disciplina || 0}\n` +
        `Asistencia,${porcentajeAsistencia}%\n\n` +
        `Detalle\n` + head + rows + '\n';
      const filename = `Reporte ${curso.nombre} ${estudiante.nombre} ${new Date().toISOString().slice(0, 10)}.csv`;
      await shareTextFile('\uFEFF' + resumen, filename, 'text/csv');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo generar el CSV');
    } finally { setLoading(false); }
  };

  if (!estudiante || !curso) {
    return <SafeAreaView style={styles.safe}><Text style={{ padding: 20 }}>Cargando...</Text></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{estudiante.nombre}</Text>
          <Text style={styles.headerSub}>Curso {curso.nombre} · N° {estudiante.numeroLista}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}>
        <Card>
          <Text style={styles.bigPct}>{porcentajeAsistencia}%</Text>
          <Text style={styles.bigSub}>Asistencia general · {data.counts.presente || 0} / {data.total} clases</Text>
        </Card>

        <View style={styles.grid}>
          {ATTENDANCE_STATES.map(s => (
            <View key={s.key} style={[styles.box, { backgroundColor: s.bg }]}>
              <Ionicons name={s.icon as any} size={20} color={s.color} />
              <Text style={[styles.boxNum, { color: s.color }]}>{data.counts[s.key] || 0}</Text>
              <Text style={[styles.boxLbl, { color: s.color }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          <TouchableOpacity
            style={[styles.shareBtn, { backgroundColor: colors.red }]}
            onPress={compartirPDF}
            disabled={loading}
            testID="report-pdf-btn"
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="document-text" size={18} color="#fff" />}
            <Text style={styles.shareTxt}>PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.shareBtn, { backgroundColor: colors.green }]}
            onPress={compartirCSV}
            disabled={loading}
            testID="report-csv-btn"
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="bar-chart" size={18} color="#fff" />}
            <Text style={styles.shareTxt}>Excel/CSV</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Detalle por fecha</Text>
        {data.detalle.length === 0 && (
          <Text style={{ color: colors.textSecondary, fontStyle: 'italic', textAlign: 'center', marginTop: 12 }}>
            Sin registros de asistencia aún
          </Text>
        )}
        {data.detalle.map((d, i) => (
          <Card key={i} style={{ marginTop: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{d.fecha}</Text>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                {d.estados.map(e => {
                  const s = ATTENDANCE_STATES.find(x => x.key === e);
                  return (
                    <View key={e} style={[styles.miniChip, { backgroundColor: s?.bg }]}>
                      <Text style={[styles.miniChipText, { color: s?.color }]}>{s?.label || e}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  bigPct: { fontSize: 56, fontWeight: '800', color: colors.green, textAlign: 'center' },
  bigSub: { textAlign: 'center', color: colors.textSecondary, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.md },
  box: { flexGrow: 1, minWidth: '30%', padding: 10, borderRadius: radius.md, alignItems: 'center', gap: 2 },
  boxNum: { fontSize: 22, fontWeight: '800' },
  boxLbl: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  shareBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, borderRadius: radius.md },
  shareTxt: { color: '#fff', fontWeight: '700' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 4 },
  miniChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  miniChipText: { fontSize: 11, fontWeight: '700' },
});
