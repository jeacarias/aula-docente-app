import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Platform, View, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { ensurePermissions } from '../src/utils/notifications';

export default function RootLayout() {
  // Pre-cargar fuente de Ionicons para evitar "Font file for ionicons is empty"
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
  });

  useEffect(() => {
    if (Platform.OS !== 'web') {
      ensurePermissions().catch(() => {});
    }
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E3A8A' }}>
        <ActivityIndicator size="large" color="#fff" />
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
