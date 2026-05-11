import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '../src/components/Icon';
import { colors, radius, spacing } from '../src/theme';
import { Card } from '../src/components/UI';
import { exportAllData, importAllData, backupMeta, clearAllData } from '../src/utils/storage';
import { shareTextFile, writeAndOverwrite, pickFile, buildBackupFilename } from '../src/utils/files';

export default function SettingsScreen() {
  const router = useRouter();
  const [lastBackup, setLastBackup] = useState<{ uri: string; name: string; ts: string } | null>(null);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => { backupMeta.getLast().then(setLastBackup); }, []);

  const generarNueva = async () => {
    setLoading(true);
    try {
      const json = await exportAllData();
      const filename = buildBackupFilename();
      // En nativo escribimos el archivo y guardamos URI
      let savedUri = '';
      if (Platform.OS !== 'web') {
        const FS = require('expo-file-system/legacy');
        const docDir = FS.documentDirectory;
        savedUri = docDir + filename;
        await FS.writeAsStringAsync(savedUri, json, { encoding: FS.EncodingType?.UTF8 || 'utf8' });
      }
      await shareTextFile(json, filename, 'application/json');
      const info = { uri: savedUri, name: filename, ts: new Date().toISOString() };
      await backupMeta.setLast(info);
      setLastBackup(info);
      Alert.alert('✅ Copia generada', `Archivo: ${filename}`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo generar la copia');
    } finally { setLoading(false); }
  };

  const actualizarExistente = async () => {
    if (!lastBackup) {
      Alert.alert('Sin copia previa', 'Primero genera una copia nueva.');
      return;
    }
    setLoading(true);
    try {
      const json = await exportAllData();
      if (Platform.OS === 'web' || !lastBackup.uri) {
        // En web simplemente generamos otra descarga con el mismo nombre
        await shareTextFile(json, lastBackup.name, 'application/json');
      } else {
        await writeAndOverwrite(json, lastBackup.uri);
      }
      const info = { ...lastBackup, ts: new Date().toISOString() };
      await backupMeta.setLast(info);
      setLastBackup(info);
      Alert.alert('✅ Copia actualizada', `Sobrescrita: ${lastBackup.name}`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo actualizar');
    } finally { setLoading(false); }
  };

  const restaurar = async () => {
    Alert.alert(
      'Restaurar copia',
      'Esto reemplazará TODA la información actual con la copia seleccionada. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, restaurar',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const file = await pickFile(['application/json', '.json']);
              if (!file) { setLoading(false); return; }
              await importAllData(file.text);
              Alert.alert('✅ Restaurado', `Datos cargados desde ${file.name}.`, [
                { text: 'OK', onPress: () => router.replace('/(tabs)') },
              ]);
            } catch (e: any) {
              Alert.alert('Error', 'Archivo inválido o corrupto: ' + (e?.message || ''));
            } finally { setLoading(false); }
          },
        },
      ]
    );
  };

  const borrarTodo = () => {
    Alert.alert(
      '⚠️ Borrar todo',
      'Esto eliminará TODOS los datos (materias, clases, cursos, asistencias, tareas). Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            await backupMeta.clear();
            setLastBackup(null);
            Alert.alert('Datos borrados', 'Toda la información local fue eliminada.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configuración</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}>
        <Text style={styles.sectionTitle}>Copia de seguridad</Text>
        <Text style={styles.sectionSub}>
          Tus datos se guardan localmente en este celular. Genera una copia para no perder información al cambiar de dispositivo.
        </Text>

        {lastBackup && (
          <Card style={{ marginTop: spacing.md, backgroundColor: colors.greenLight, borderColor: colors.green }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-circle" size={20} color={colors.green} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>Última copia</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={2}>
                  {lastBackup.name}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  {new Date(lastBackup.ts).toLocaleString('es-CO')}
                </Text>
              </View>
            </View>
          </Card>
        )}

        <TouchableOpacity style={[styles.optionBtn, { backgroundColor: colors.primary }]} onPress={generarNueva} disabled={loading} testID="backup-new-btn">
          <Ionicons name="cloud-download" size={22} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Generar nueva copia</Text>
            <Text style={styles.optionSub}>Exporta todo en .json con fecha y hora</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionBtn, { backgroundColor: lastBackup ? colors.green : colors.gray, opacity: lastBackup ? 1 : 0.6 }]}
          onPress={actualizarExistente}
          disabled={!lastBackup || loading}
          testID="backup-update-btn"
        >
          <Ionicons name="save" size={22} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Actualizar copia existente</Text>
            <Text style={styles.optionSub}>Sobrescribe la última copia</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.optionBtn, { backgroundColor: colors.yellow }]} onPress={restaurar} disabled={loading} testID="backup-restore-btn">
          <Ionicons name="cloud-download" size={22} color="#fff" style={{ transform: [{ rotate: '180deg' }] }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Restaurar desde copia</Text>
            <Text style={styles.optionSub}>Elegir archivo .json y reemplazar datos</Text>
          </View>
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Zona de peligro</Text>
        <TouchableOpacity style={[styles.optionBtn, { backgroundColor: colors.red }]} onPress={borrarTodo} testID="clear-all-btn">
          <Ionicons name="trash" size={22} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Borrar todos los datos</Text>
            <Text style={styles.optionSub}>Reinicia la app a estado inicial</Text>
          </View>
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Acerca de</Text>
        <Card style={{ marginTop: spacing.sm }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>Aula Docente · v1.0</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
            App de gestión académica para docentes de básica secundaria. Datos guardados en este dispositivo.
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', marginTop: 4 },
  sectionSub: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
  optionBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, borderRadius: radius.lg, marginTop: spacing.sm },
  optionTitle: { color: '#fff', fontWeight: '700', fontSize: 15 },
  optionSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
});
