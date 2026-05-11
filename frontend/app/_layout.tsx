import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { ensurePermissions } from '../src/utils/notifications';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') {
      ensurePermissions().catch(() => {});
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" backgroundColor="#1E3A8A" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8FAFC' } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="clase/[id]" />
          <Stack.Screen name="curso/[id]" />
          <Stack.Screen name="asistencia/[cursoId]" />
          <Stack.Screen name="reporte/[cursoId]" />
          <Stack.Screen name="reporte-estudiante/[cursoId]/[estudianteId]" />
          <Stack.Screen name="reunion/[id]" />
          <Stack.Screen name="camara/[claseId]" />
          <Stack.Screen name="settings" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
