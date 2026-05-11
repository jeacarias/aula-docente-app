import { Platform } from 'react-native';
import Constants from 'expo-constants';

// expo-notifications fue removido de Expo Go desde SDK 53.
// Solo lo usamos cuando NO estamos en Expo Go (dev build / standalone).
const isExpoGo = Constants.executionEnvironment === 'storeClient';

let Notifications: any = null;
let initialized = false;

function getNotifications() {
  if (initialized) return Notifications;
  initialized = true;
  if (Platform.OS === 'web' || isExpoGo) return null;
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    return Notifications;
  } catch {
    Notifications = null;
    return null;
  }
}

export async function ensurePermissions(): Promise<boolean> {
  const N = getNotifications();
  if (!N) return false;
  try {
    const { status: existing } = await N.getPermissionsAsync();
    let final = existing;
    if (existing !== 'granted') {
      const { status } = await N.requestPermissionsAsync();
      final = status;
    }
    return final === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleReminder(title: string, body: string, dateISO: string): Promise<string | null> {
  const N = getNotifications();
  if (!N) return null;
  try {
    const ok = await ensurePermissions();
    if (!ok) return null;
    const trigger = new Date(dateISO);
    if (trigger.getTime() <= Date.now()) return null;
    const id = await N.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: trigger } as any,
    });
    return id;
  } catch {
    return null;
  }
}

export async function cancelAll() {
  const N = getNotifications();
  if (!N) return;
  try { await N.cancelAllScheduledNotificationsAsync(); } catch {}
}

export const notificationsAvailable = () => !!getNotifications();
