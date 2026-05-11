import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect, useState } from 'react';
import { Platform, View, ActivityIndicator, Text } from 'react-native';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { ensurePermissions } from '../src/utils/notifications';

export default function RootLayout() {
  // Intentamos precargar Ionicons, pero NO bloqueamos el render si falla
  // (en Expo Go la carga de fuentes a veces falla y deja la app colgada).
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
  });
  const [forceShow, setForceShow] = useState(false);

  useEffect(() => {
    // Si en 2 segundos no cargó, mostramos la app igual.
    const t = setTimeout(() => setForceShow(true), 2000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      ensurePermissions().catch(() => {});
    }
  }, []);

  const ready = fontsLoaded || !!fontError || forceShow;

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E3A8A' }}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={{ color: '#fff', marginTop: 12, fontSize: 14 }}>Cargando...</Text>
      </View>
    );
  }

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
          <Stack.Screen name="reunion/[id]" />
          <Stack.Screen name="camara/[claseId]" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
