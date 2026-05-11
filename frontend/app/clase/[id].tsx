import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Card, EmptyState } from '../../src/components/UI';
import VoiceModal from '../../src/components/VoiceModal';
import { clasesStore, Clase, materiasStore, Materia, cursosStore, Curso, tareasStore } from '../../src/utils/storage';
import * as Sharing from 'expo-sharing';

const BACKEND = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ClaseScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; materiaId?: string }>();
  const id = params.id as string;
  const isNew = id === 'new';
  const isList = id === 'list';
  const materiaIdParam = params.materiaId as string | undefined;

  const [materia, setMateria] = useState<Materia | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [clase, setClase] = useState<Clase | null>(null);
  const [clases, setClases] = useState<Clase[]>([]);
  const [form, setForm] = useState({
    fecha: new Date().toISOString().slice(0, 10),
    tema: '', hastaDonde: '', pendientes: '', cursoId: '',
    tareas: [] as string[], nuevaTarea: '',
  });
  const [voiceTarget, setVoiceTarget] = useState<'tema' | 'hastaDonde' | 'pendientes' | 'nuevaTarea' | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [sugerencia, setSugerencia] = useState('');
  const [loadingSugerencia, setLoadingSugerencia] = useState(false);

  const load = useCallback(async () => {
    setCursos(await cursosStore.list());
    if (materiaIdParam) {
      const all = await materiasStore.list();
      const m = all.find(x => x.id === materiaIdParam);
      setMateria(m || null);
    }
    if (isList && materiaIdParam) {
      setClases(await clasesStore.byMateria(materiaIdParam));
    } else if (!isNew && !isList) {
      const c = await clasesStore.byId(id);
      setClase(c);
      if (c) {
        const all = await materiasStore.list();
        setMateria(all.find(x => x.id === c.materiaId) || null);
      }
    }
  }, [id, isNew, isList, materiaIdParam]);

  useEffect(() => { load(); }, [load]);

  const guardar = async () => {
    if (!form.tema.trim()) { Alert.alert('Falta el tema', 'Por favor escribe el tema de la clase'); return; }
    if (!materiaIdParam) return;
    const c = await clasesStore.add({
      materiaId: materiaIdParam, cursoId: form.cursoId || undefined,
      fecha: form.fecha, tema: form.tema.trim(), hastaDonde: form.hastaDonde.trim(),
      pendientes: form.pendientes.trim(), tareas: form.tareas, fotos: [], pdfs: [],
    });
    router.replace({ pathname: '/clase/[id]', params: { id: c.id } });
  };

  const addTarea = () => {
    const t = form.nuevaTarea.trim();
    if (!t) return;
    setForm(f => ({ ...f, tareas: [...f.tareas, t], nuevaTarea: '' }));
  };

  const eliminarClase = () => {
    if (!clase) return;
    Alert.alert('Eliminar clase', '¿Eliminar esta clase y sus fotos/PDF?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await clasesStore.remove(clase.id); router.back(); } },
    ]);
  };

  const pedirSugerencia = async () => {
    if (!clase) return;
    setLoadingSugerencia(true);
    setSugerencia('');
    try {
      const curso = cursos.find(c => c.id === clase.cursoId);
      const res = await fetch(`${BACKEND}/api/ai/suggest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tema: clase.tema,
          materia: materia?.nombre,
          grado: curso?.nombre,
          contexto: clase.pendientes || undefined,
        }),
      });
      const data = await res.json();
      setSugerencia(data?.sugerencia || 'Sin sugerencia');
    } catch {
      setSugerencia('Error consultando IA. Intenta de nuevo.');
    } finally {
      setLoadingSugerencia(false);
    }
  };

  const compartirPDF = async (uri: string) => {
    try {
      if (Platform.OS === 'web') {
        const a = document.createElement('a');
        a.href = uri;
        a.download = uri.split('/').pop() || 'evidencia.pdf';
        a.click();
      } else {
        const can = await Sharing.isAvailableAsync();
        if (can) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      }
    } catch (e: any) { Alert.alert('Error', e?.message || 'No se pudo compartir'); }
  };

  // ====== LISTA DE CLASES ======
  if (isList) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.header, { backgroundColor: materia?.color || colors.primary }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{materia?.nombre || 'Clases'}</Text>
            <Text style={styles.headerSub}>{clases.length} clases registradas</Text>
          </View>
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => router.replace({ pathname: '/clase/[id]', params: { id: 'new', materiaId: materiaIdParam || '' } })}
            testID="new-clase-btn"
          >
            <Ionicons name="add" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.md }}>
          {clases.length === 0 && (
            <EmptyState
              icon={<Ionicons name="book-outline" size={48} color={colors.gray} />}
              title="Sin clases aún"
              subtitle="Registra tu primera clase"
            />
          )}
          {clases.map(c => (
            <TouchableOpacity
              key={c.id}
              style={styles.claseRow}
              onPress={() => router.push({ pathname: '/clase/[id]', params: { id: c.id } })}
              testID={`clase-${c.id}`}
            >
              <View style={[styles.fechaBox, { backgroundColor: materia?.color || colors.primary }]}>
                <Text style={styles.fechaDia}>{c.fecha.slice(8, 10)}</Text>
                <Text style={styles.fechaMes}>{c.fecha.slice(5, 7)}/{c.fecha.slice(2, 4)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.claseTema} numberOfLines={2}>{c.tema}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  {c.tareas.length > 0 && <Text style={styles.miniTag}>{c.tareas.length} tareas</Text>}
                  {c.pdfs.length > 0 && <Text style={styles.miniTag}>{c.pdfs.length} PDF</Text>}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.gray} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ====== NUEVA CLASE ======
  if (isNew) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.header, { backgroundColor: materia?.color || colors.primary }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Nueva clase</Text>
            <Text style={styles.headerSub}>{materia?.nombre}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}>
          <Text style={styles.label}>Fecha</Text>
          <TextInput style={styles.input} value={form.fecha} onChangeText={v => setForm(f => ({ ...f, fecha: v }))} placeholder="YYYY-MM-DD" placeholderTextColor={colors.gray} />

          <Text style={styles.label}>Curso</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {cursos.length === 0 && <Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>Crea un curso primero (pestaña Cursos)</Text>}
            {cursos.map(c => (
              <TouchableOpacity
                key={c.id}
                style={[styles.cursoChip, form.cursoId === c.id && { backgroundColor: colors.primary }]}
                onPress={() => setForm(f => ({ ...f, cursoId: f.cursoId === c.id ? '' : c.id }))}
              >
                <Text style={[styles.cursoChipText, form.cursoId === c.id && { color: '#fff' }]}>{c.nombre}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {(['tema', 'hastaDonde', 'pendientes'] as const).map(field => (
            <View key={field}>
              <Text style={styles.label}>
                {field === 'tema' ? 'Tema visto' : field === 'hastaDonde' ? 'Hasta dónde se llegó' : 'Pendientes próxima clase'}
              </Text>
              <View style={{ position: 'relative' }}>
                <TextInput
                  style={[styles.input, { minHeight: 70, textAlignVertical: 'top', paddingRight: 44 }]}
                  multiline
                  value={(form as any)[field]}
                  onChangeText={v => setForm(f => ({ ...f, [field]: v }))}
                  placeholder={field === 'tema' ? 'Ej. Sustracción de enteros' : ''}
                  placeholderTextColor={colors.gray}
                  testID={`input-${field}`}
                />
                <TouchableOpacity
                  style={styles.micField}
                  onPress={() => { setVoiceTarget(field); setVoiceOpen(true); }}
                  testID={`mic-${field}`}
                >
                  <Ionicons name="mic" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <Text style={styles.label}>Tareas</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <View style={{ flex: 1, position: 'relative' }}>
              <TextInput
                style={[styles.input, { paddingRight: 44 }]}
                value={form.nuevaTarea}
                onChangeText={v => setForm(f => ({ ...f, nuevaTarea: v }))}
                placeholder="Escribe una tarea..."
                placeholderTextColor={colors.gray}
                testID="input-nuevaTarea"
              />
              <TouchableOpacity
                style={styles.micField}
                onPress={() => { setVoiceTarget('nuevaTarea'); setVoiceOpen(true); }}
                testID="mic-nuevaTarea"
              >
                <Ionicons name="mic" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.addTareaBtn} onPress={addTarea} testID="add-tarea-clase">
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          {form.tareas.map((t, i) => (
            <View key={i} style={styles.tareaItem}>
              <Ionicons name="checkbox-outline" size={18} color={colors.primary} />
              <Text style={{ flex: 1, color: colors.text }}>{t}</Text>
              <TouchableOpacity onPress={() => setForm(f => ({ ...f, tareas: f.tareas.filter((_, x) => x !== i) }))}>
                <Ionicons name="close" size={18} color={colors.red} />
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity style={styles.saveBtn} onPress={guardar} testID="save-clase-btn">
            <Ionicons name="save" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>Guardar clase</Text>
          </TouchableOpacity>
        </ScrollView>

        <VoiceModal
          visible={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          onAccept={(t) => {
            if (!voiceTarget) return;
            setForm(f => ({ ...f, [voiceTarget]: (f as any)[voiceTarget] ? `${(f as any)[voiceTarget]} ${t}` : t }));
          }}
          title="Dictar"
        />
      </SafeAreaView>
    );
  }

  // ====== VER CLASE ======
  if (!clase) {
    return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 80 }} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.header, { backgroundColor: materia?.color || colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{clase.tema}</Text>
          <Text style={styles.headerSub}>{materia?.nombre} · {clase.fecha}</Text>
        </View>
        <TouchableOpacity onPress={eliminarClase} style={styles.backBtn} testID="clase-delete-btn">
          <Ionicons name="trash" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md }}>
        <Card>
          <Text style={styles.sectionTitle}>📚 Tema</Text>
          <Text style={styles.body}>{clase.tema}</Text>
          {!!clase.hastaDonde && (<><Text style={[styles.sectionTitle, { marginTop: 12 }]}>📍 Hasta dónde</Text><Text style={styles.body}>{clase.hastaDonde}</Text></>)}
          {!!clase.pendientes && (<><Text style={[styles.sectionTitle, { marginTop: 12 }]}>⏭️ Pendientes</Text><Text style={styles.body}>{clase.pendientes}</Text></>)}
        </Card>

        {clase.tareas.length > 0 && (
          <Card style={{ marginTop: spacing.md }}>
            <Text style={styles.sectionTitle}>✅ Tareas</Text>
            {clase.tareas.map((t, i) => (
              <View key={i} style={styles.tareaItem}>
                <Ionicons name="ellipse-outline" size={18} color={colors.primary} />
                <Text style={{ flex: 1, color: colors.text }}>{t}</Text>
              </View>
            ))}
          </Card>
        )}

        <Card style={{ marginTop: spacing.md }}>
          <Text style={styles.sectionTitle}>📸 Evidencias fotográficas</Text>
          <Text style={[styles.body, { color: colors.textSecondary, fontSize: 13 }]}>
            Toma fotos del cuaderno y genera un PDF para compartir.
          </Text>
          <TouchableOpacity
            style={styles.cameraBtn}
            onPress={() => router.push({ pathname: '/camara/[claseId]', params: { claseId: clase.id } })}
            testID="open-camera-btn"
          >
            <Ionicons name="camera" size={20} color="#fff" />
            <Text style={styles.cameraBtnText}>Abrir cámara</Text>
          </TouchableOpacity>

          {clase.pdfs.length > 0 && (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>PDFs generados ({clase.pdfs.length})</Text>
              {clase.pdfs.map((p, i) => (
                <TouchableOpacity key={i} style={styles.pdfRow} onPress={() => compartirPDF(p.uri)}>
                  <Ionicons name="document-text" size={22} color={colors.red} />
                  <Text style={{ flex: 1, fontSize: 13, color: colors.text }} numberOfLines={2}>{p.nombre}</Text>
                  <Ionicons name="share-social" size={18} color={colors.primary} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Card>

        <Card style={{ marginTop: spacing.md, backgroundColor: '#FFFBEB' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="sparkles" size={18} color={colors.yellow} />
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Asistente IA</Text>
          </View>
          <Text style={[styles.body, { color: colors.textSecondary, fontSize: 13 }]}>
            Pide sugerencias para la próxima clase basadas en este tema.
          </Text>
          <TouchableOpacity style={styles.aiBtn} onPress={pedirSugerencia} disabled={loadingSugerencia} testID="ai-suggest-btn">
            {loadingSugerencia ? <ActivityIndicator color="#fff" /> : <Ionicons name="bulb" size={18} color="#fff" />}
            <Text style={styles.aiBtnText}>{loadingSugerencia ? 'Generando...' : 'Sugerir actividades'}</Text>
          </TouchableOpacity>
          {!!sugerencia && (
            <View style={styles.sugBox}>
              <Text style={{ color: colors.text, lineHeight: 20 }}>{sugerencia}</Text>
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  newBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.md, marginBottom: 6, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  micField: { position: 'absolute', right: 8, top: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  cursoChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surfaceAlt },
  cursoChipText: { color: colors.text, fontWeight: '600' },
  addTareaBtn: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  tareaItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, backgroundColor: colors.surfaceAlt, borderRadius: 8, marginTop: 6 },
  saveBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: spacing.lg, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.green },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6 },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  cameraBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.primary },
  cameraBtnText: { color: '#fff', fontWeight: '700' },
  pdfRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
  aiBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.yellow },
  aiBtnText: { color: '#fff', fontWeight: '700' },
  sugBox: { marginTop: 10, padding: 12, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.yellowLight },
  claseRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm },
  fechaBox: { width: 50, height: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  fechaDia: { color: '#fff', fontSize: 18, fontWeight: '800' },
  fechaMes: { color: 'rgba(255,255,255,0.85)', fontSize: 10 },
  claseTema: { fontSize: 14, fontWeight: '700', color: colors.text },
  miniTag: { fontSize: 11, color: colors.primary, backgroundColor: colors.surfaceAlt, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, fontWeight: '600' },
});
