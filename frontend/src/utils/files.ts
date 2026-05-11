import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

// Guardar texto en archivo y compartir. Soporta web (download) y nativo (share sheet).
export async function shareTextFile(content: string, filename: string, mimeType: string): Promise<void> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const docDir = (FileSystem as any).documentDirectory;
  const safeName = filename.replace(/[:\/\\?*<>|"]/g, '_');
  const uri = docDir + safeName;
  await FileSystem.writeAsStringAsync(uri, content, { encoding: FileSystem.EncodingType?.UTF8 || 'utf8' });
  const can = await Sharing.isAvailableAsync();
  if (can) {
    await Sharing.shareAsync(uri, { mimeType, dialogTitle: filename });
  }
}

export async function shareFileUri(uri: string, filename: string, mimeType: string): Promise<void> {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = uri;
    a.download = filename;
    a.click();
    return;
  }
  const can = await Sharing.isAvailableAsync();
  if (can) {
    await Sharing.shareAsync(uri, { mimeType, dialogTitle: filename });
  }
}

// Sobre-escribir archivo existente (mismo nombre/uri)
export async function writeAndOverwrite(content: string, uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    // En web no hay manejo de archivos, simulamos descarga
    await shareTextFile(content, uri.split('/').pop() || 'respaldo.json', 'application/json');
    return uri;
  }
  await FileSystem.writeAsStringAsync(uri, content, { encoding: FileSystem.EncodingType?.UTF8 || 'utf8' });
  return uri;
}

// Document Picker para abrir archivos .json o .csv
export async function pickFile(typesArray: string[]): Promise<{ uri: string; name: string; text: string } | null> {
  if (Platform.OS === 'web') {
    return new Promise(resolve => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = typesArray.join(',');
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) { resolve(null); return; }
        const text = await file.text();
        resolve({ uri: '', name: file.name, text });
      };
      input.click();
    });
  }
  const res = await DocumentPicker.getDocumentAsync({
    type: typesArray.length > 0 ? typesArray : '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled) return null;
  const asset = res.assets[0];
  const text = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType?.UTF8 || 'utf8' });
  return { uri: asset.uri, name: asset.name, text };
}

export function buildBackupFilename(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `respaldo-aula-${yyyy}-${mm}-${dd}_${hh}-${mi}.json`;
}
