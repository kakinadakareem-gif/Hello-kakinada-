import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { api } from './api'
/* Asked only when the person turns phone alerts on, never at first launch. */
export async function enablePush(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'Phone alerts work only on a real phone.'
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Updates', importance: Notifications.AndroidImportance.DEFAULT })
  const p = await Notifications.requestPermissionsAsync(); if (!p.granted) return 'Alerts are off for this app in your phone settings.'
  const projectId = Constants.expoConfig?.extra?.eas?.projectId; if (!projectId) return 'Phone alerts are not set up in this build.'
  try { const t = await Notifications.getExpoPushTokenAsync({ projectId }); await api('POST', '/me/push-tokens', { token: t.data, platform: Platform.OS }); return null } catch { return 'Phone alerts could not be turned on. Try again later.' }
}
