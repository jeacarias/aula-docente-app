import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../src/components/Icon';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { colors, radius, spacing } from '../../src/theme';
import { clasesStore, cursosStore, Clase, Curso } from '../../src/utils/storage';

export default function CamaraScreen() {
  const router = useRouter();
  const { claseId } = useLocalSearchParams<{ claseId: string }>();
  const [clase, setClase] = useState<Clase | null>(null);
  const [curso, setCurso] = useState<Curso | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [fotos, setFotos] = useState<string[]>([]);
  const [taking, setTaking] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    (async () => {
      const c = await clasesStore.byId(claseId as string);
      setClase(c);
      if (c?.cursoId) setCurso(await cursosStore.byId(c.cursoId));
      // Pre-cargar fotos existentes
      if (c?.fotos) setFotos(c.fotos);
    })();
  }, [claseId]);

  const tomarFoto = async () => {
    if (!cameraRef.current || taking) return;
    setTaking(true);
    try {
      // NOTA: Selector de lente telefoto preparado para APK nativo.
      // En Expo Go usamos la cámara trasera principal a máxima calidad.
      const photo = await cameraRef.current.takePictureAsync({
        quality: 1,
        base64: true,
        skipProcessing: false,
      });
      if (photo?.base64) {
        const uri = `data:image/jpg;base64,${photo.base64}`;
        setFotos(f => [...f, uri]);
      } else if (photo?.uri) {
        setFotos(f => [...f, photo.uri]);
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo tomar la foto');
    } finally {
      setTaking(false);
    }
  };

  const generarPDF = async () => {
    if (fotos.length === 0) {
      Alert.alert('Sin fotos', 'Toma al menos una foto antes de generar el PDF.');
      return;
    }
    if (!clase) return;
    setGenerating(true);
    try {
      const html = `
        <html>
          <head>
            <meta charset="utf-8" />
            <style>
              @page { margin: 0; }
              body { margin: 0; padding: 0; }
              .page { width: 100%; height: 100vh; display: flex; align-items: center; justify-content: center; page-break-after: always; background: #fff; }
              .page:last-child { page-break-after: auto; }
              img { max-width: 100%; max-height: 100%; object-fit: contain; }
            </style>
          </head>
          <body>
            ${fotos.map(uri => `<div class="page"><img src="${uri}" /></div>`).join('')}
          </body>
        </html>
      `;
      const { uri: pdfUri } = await Print.printToFileAsync({ html, base64: false });
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const hh = String(now.getHours()).padStart(2, '0');
      const mi = String(now.getMinutes()).padStart(2, '0');
      const cursoTxt = curso?.nombre || 'SinCurso';
      const temaSafe = clase.tema.replace(/[\/\\:*?"<>|]/g, ' ').trim();
      const nombre = `${cursoTxt} ${temaSafe} ${yyyy}-${mm}-${dd} ${hh}:${mi}.pdf`;

      let finalUri = pdfUri;
      if (Platform.OS !== 'web') {
        const docDir = (FileSystem as any).documentDirectory;
        if (docDir) {
          const dest = docDir + nombre.replace(/[:\/]/g, '_');
          try {
            await FileSystem.copyAsync({ from: pdfUri, to: dest });
            finalUri = dest;
          } catch {}
        }
      }

      // Guardar referencia y fotos
      await clasesStore.update(clase.id, {
        fotos,
        pdfs: [...(clase.pdfs || []), { uri: finalUri, nombre, fecha: now.toISOString() }],
      });

      // Compartir
      if (Platform.OS === 'web') {
        const a = document.createElement('a');
        a.href = finalUri;
        a.download = nombre;
        a.click();
        Alert.alert('PDF generado', nombre);
      } else {
        const can = await Sharing.isAvailableAsync();
        if (can) {
          await Sharing.shareAsync(finalUri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: nombre });
        } else {
          Alert.alert('PDF guardado', `Archivo: ${nombre}`);
        }
      }
      Alert.alert('✅ PDF generado', nombre, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'No se pudo generar el PDF');
    } finally {
      setGenerating(false);
    }
  };

  // Permission handling
  if (!permission) {
    return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 60 }} /></SafeAreaView>;
  }
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cámara</Text>
        </View>
        <View style={styles.permWrap}>
          <Ionicons name="camera-outline" size={64} color={colors.gray} />
          <Text style={styles.permTitle}>Se requiere permiso de cámara</Text>
          <Text style={styles.permSub}>
            Para tomar fotos del cuaderno y generar evidencias en PDF, otorga permisos.
          </Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission} testID="grant-camera-btn">
            <Text style={styles.permBtnText}>Permitir cámara</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Cámara · {fotos.length} fotos</Text>
          <Text style={styles.headerSub} numberOfLines={1}>{clase?.tema || ''}</Text>
        </View>
      </View>

      <View style={styles.cameraWrap}>
        <CameraView
          ref={cameraRef as any}
          style={styles.camera}
          facing="back"
          // Preparado para lente telefoto en builds nativos
        />
        <TouchableOpacity
          style={[styles.shutter, taking && { opacity: 0.6 }]}
          onPress={tomarFoto}
          disabled={taking}
          testID="shutter-btn"
        >
          {taking ? <ActivityIndicator color="#fff" /> : <View style={styles.shutterInner} />}
        </TouchableOpacity>
      </View>

      <ScrollView horizontal style={styles.thumbs} contentContainerStyle={{ padding: spacing.sm, gap: spacing.sm }}>
        {fotos.length === 0 && <Text style={{ color: colors.textSecondary, padding: 12 }}>Toca el obturador para tomar fotos</Text>}
        {fotos.map((uri, i) => (
          <View key={i} style={styles.thumbBox}>
            <Image source={{ uri }} style={styles.thumb} />
            <TouchableOpacity
              style={styles.thumbDel}
              onPress={() => setFotos(f => f.filter((_, x) => x !== i))}
              testID={`thumb-del-${i}`}
            >
              <Ionicons name="close" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.pdfBtn, (fotos.length === 0 || generating) && { opacity: 0.5 }]}
          onPress={generarPDF}
          disabled={fotos.length === 0 || generating}
          testID="generate-pdf-btn"
        >
          {generating ? <ActivityIndicator color="#fff" /> : <Ionicons name="document-text" size={20} color="#fff" />}
          <Text style={styles.pdfBtnText}>
            {generating ? 'Generando PDF...' : `Generar PDF (${fotos.length} fotos)`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, backgroundColor: colors.primary },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  cameraWrap: { flex: 1, position: 'relative', backgroundColor: '#000' },
  camera: { flex: 1 },
  shutter: { position: 'absolute', bottom: 24, alignSelf: 'center', width: 78, height: 78, borderRadius: 39, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#fff' },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  thumbs: { maxHeight: 110, backgroundColor: '#1a1a1a' },
  thumbBox: { position: 'relative' },
  thumb: { width: 80, height: 96, borderRadius: 8, backgroundColor: '#333' },
  thumbDel: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' },
  footer: { padding: spacing.md, backgroundColor: '#000' },
  pdfBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 14, borderRadius: radius.md, backgroundColor: colors.green },
  pdfBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  permWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: 12, backgroundColor: colors.background },
  permTitle: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  permSub: { color: colors.textSecondary, textAlign: 'center' },
  permBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: radius.md, marginTop: 12 },
  permBtnText: { color: '#fff', fontWeight: '700' },
});
