import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { Header, Card, EmptyState } from '../../src/components/UI';
import MicButton from '../../src/components/MicButton';
import VoiceModal from '../../src/components/VoiceModal';
import { materiasStore, clasesStore, Materia, Clase, exportAllData } from '../../src/utils/storage';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';

const MATERIA_COLORS = ['#1E3A8A', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316', '#06B6D4', '#EC4899'];

export default function ClasesScreen() {
  const router = useRouter();
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [clases, setClases] = useState<Clase[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);

  const load = useCallback(async () => {
    setMaterias(await materiasStore.list());
    setClases(await clasesStore.list());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleAdd = async () => {
    if (!nuevoNombre.trim()) return;
    const color = MATERIA_COLORS[materias.length % MATERIA_COLORS.length];
    await materiasStore.add(nuevoNombre.trim(), color);
    setNuevoNombre('');
    setAddOpen(false);
    load();
  };

  const handleDelete = (m: Materia) => {
    Alert.alert(
      'Eliminar materia',
      `¿Eliminar "${m.nombre}"? Las clases registradas se conservarán.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => { await materiasStore.remove(m.id); load(); },
        },
      ]
    );
  };

  const handleExport = async () => {
    try {
      const json = await exportAllData();
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `respaldo-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Alert.alert('Respaldo descargado', 'Tu archivo JSON se descargó al dispositivo.');
      } else {
        const uri = (FileSystem as any).documentDirectory + `respaldo-${Date.now()}.json`;
        await FileSystem.writeAsStringAsync(uri, json);
        const can = await Sharing.isAvailableAsync();
        if (can) {
          await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Respaldo de datos' });
        } else {
          Alert.alert('Guardado', `Respaldo en: ${uri}`);
        }
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo exportar');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Mis Materias"
        subtitle={`${materias.length} materias · ${clases.length} clases`}
        right={
          <TouchableOpacity onPress={() => router.push('/settings')} style={styles.iconBtn} testID="settings-btn">
            <Ionicons name="settings" size={22} color="#fff" />
          </TouchableOpacity>
        }
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.md, paddingBottom: 140 }}>
        <TouchableOpacity
          style={styles.addCard}
          onPress={() => setAddOpen(true)}
          testID="add-materia-btn"
        >
          <Ionicons name="add-circle" size={26} color={colors.primary} />
          <Text style={styles.addText}>Nueva materia</Text>
        </TouchableOpacity>

        {materias.length === 0 && (
          <EmptyState
            icon={<Ionicons name="book-outline" size={48} color={colors.gray} />}
            title="Aún no tienes materias"
            subtitle="Crea tu primera materia para empezar a registrar tus clases."
          />
        )}

        {materias.map((m) => {
          const clasesM = clases.filter(c => c.materiaId === m.id);
          const ultima = clasesM.sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
          return (
            <Card key={m.id} style={{ marginTop: spacing.md }}>
              <View style={styles.materiaRow}>
                <View style={[styles.materiaDot, { backgroundColor: m.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.materiaName}>{m.nombre}</Text>
                  <Text style={styles.materiaSub}>
                    {clasesM.length} {clasesM.length === 1 ? 'clase registrada' : 'clases registradas'}
                    {ultima ? ` · última: ${ultima.fecha}` : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(m)} style={{ padding: 6 }} testID={`materia-delete-${m.id}`}>
                  <Ionicons name="trash-outline" size={20} color={colors.red} />
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: m.color }]}
                  onPress={() => router.push({ pathname: '/clase/[id]', params: { id: 'new', materiaId: m.id } })}
                  testID={`materia-add-clase-${m.id}`}
                >
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.actionBtnText}>Nueva clase</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.surfaceAlt }]}
                  onPress={() => router.push({ pathname: '/clase/[id]', params: { id: 'list', materiaId: m.id } })}
                  testID={`materia-view-${m.id}`}
                >
                  <Ionicons name="list" size={18} color={colors.text} />
                  <Text style={[styles.actionBtnText, { color: colors.text }]}>Ver clases</Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <MicButton onPress={() => setVoiceOpen(true)} />
      <VoiceModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onAccept={(t) => { setNuevoNombre(t); setAddOpen(true); }}
        title="Dictar nombre de materia"
      />

      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nueva materia</Text>
            <TextInput
              value={nuevoNombre}
              onChangeText={setNuevoNombre}
              placeholder="Ej. Matemáticas 7°"
              placeholderTextColor={colors.gray}
              style={styles.input}
              autoFocus
              testID="materia-nombre-input"
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setAddOpen(false)}>
                <Text style={styles.btnGhostText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleAdd} testID="materia-save-btn">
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
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  addCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed',
  },
  addText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  materiaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  materiaDot: { width: 12, height: 12, borderRadius: 6 },
  materiaName: { fontSize: 17, fontWeight: '700', color: colors.text },
  materiaSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10, borderRadius: radius.md },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: '#fff', borderRadius: radius.lg, padding: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: spacing.md, color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontSize: 16, color: colors.text, backgroundColor: '#fff' },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.surfaceAlt },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
});
