import { Platform, PermissionsAndroid } from 'react-native';
import messaging from '@react-native-firebase/messaging';
const NOTIFICATION_BASE_URL = 'https://dprrurhjt2.execute-api.ap-south-1.amazonaws.com';
import { getAuthData } from '../utils/secureStore';
import { getAppType } from './appConfig';
import { logNotificationTapped } from '../utils/analytics';

// ─── Private Helpers ────────────────────────────────────────────────────────

const authHeaders = (authToken: string) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${authToken}`,
  'X-App-Type': getAppType(),
});

const getAuthToken = async (): Promise<string | null> => {
  const authData = await getAuthData();
  return authData?.token ?? null;
};

const getFCMToken = async (): Promise<string | null> => {
  try {
    return await messaging().getToken();
  } catch (e) {
    console.warn('[FCM] Failed to get token:', e);
    return null;
  }
};

const postTokenToBackend = async (fcmToken: string, authToken: string): Promise<void> => {
  const url = `${NOTIFICATION_BASE_URL}/notifications/save-token`;
  const body = { token: fcmToken };
  console.log(`[FCM] curl -X POST '${url}' \\\n  -H 'Content-Type: application/json' \\\n  -H 'Authorization: Bearer ${authToken}' \\\n  -H 'X-App-Type: ${getAppType()}' \\\n  -d '${JSON.stringify(body)}'`);
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(authToken),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  console.log('[FCM] save-token status:', res.status, '| response:', JSON.stringify(data));
};

// ─── Permission ──────────────────────────────────────────────────────────────

const requestNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  }

  const authStatus = await messaging().requestPermission();
  return (
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL
  );
};

export async function registerForPushNotifications(): Promise<void> {
  const granted = await requestNotificationPermission();
  if (granted) {
    await saveNotificationToken();
  }
}

// ─── Token Registration ──────────────────────────────────────────────────────

const saveNotificationToken = async (): Promise<void> => {
  try {
    const authToken = await getAuthToken();
    if (!authToken) {
      console.log('[FCM] saveNotificationToken: no auth token, skipping');
      return;
    }

    const fcmToken = await getFCMToken();
    if (!fcmToken) {
      console.log('[FCM] saveNotificationToken: no FCM token, skipping');
      return;
    }

    await postTokenToBackend(fcmToken, authToken);
  } catch (e) {
    console.warn('[FCM] saveNotificationToken failed:', e);
  }
}

export async function deleteNotificationToken(): Promise<void> {
  try {
    const authToken = await getAuthToken();
    if (!authToken) {
      console.log('[FCM] deleteNotificationToken: no auth token, skipping');
      return;
    }

    const fcmToken = await getFCMToken();
    if (!fcmToken) {
      console.log('[FCM] deleteNotificationToken: no FCM token, skipping');
      return;
    }

    const url = `${NOTIFICATION_BASE_URL}/notifications/delete-token`;
    const body = { token: fcmToken };
    console.log(`[FCM] curl -X DELETE '${url}' \\\n  -H 'Content-Type: application/json' \\\n  -H 'Authorization: Bearer ${authToken}' \\\n  -H 'X-App-Type: ${getAppType()}' \\\n  -d '${JSON.stringify(body)}'`);
    const res = await fetch(url, {
      method: 'DELETE',
      headers: authHeaders(authToken),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    console.log('[FCM] delete-token status:', res.status, '| response:', JSON.stringify(data));
  } catch (e) {
    console.warn('[FCM] deleteNotificationToken failed:', e);
  }
}

// ─── Root-level Handlers (call from index.js) ───────────────────────────────

export function registerTokenRefreshHandler() {
  try {
    messaging().onTokenRefresh(async newToken => {
      console.log('[FCM] Token refreshed, registering new token...');
      const authToken = await getAuthToken();
      if (!authToken) {
        console.log('[FCM] Token refresh: user not logged in, skipping');
        return;
      }
      await postTokenToBackend(newToken, authToken);
    });
  } catch (e) {
    console.warn('[FCM] registerTokenRefreshHandler failed:', e);
  }
}

export function registerBackgroundHandler() {
  try {
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('[FCM] Background message:', remoteMessage);
    });
  } catch (e) {
    console.warn('[FCM] registerBackgroundHandler failed:', e);
  }
}

export function setupNotificationListeners() {
  try {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log('[FCM] Foreground message:', remoteMessage);
      // TODO: Show in-app notification UI
    });

    messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('[FCM] Opened from background:', remoteMessage);
      logNotificationTapped({ type: remoteMessage.data?.type });
      // TODO: Navigate based on remoteMessage.data
    });

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('[FCM] Opened from quit state:', remoteMessage);
          logNotificationTapped({ type: remoteMessage.data?.type });
          // TODO: Navigate based on remoteMessage.data
        }
      });

    return unsubscribe;
  } catch (e) {
    console.warn('[FCM] setupNotificationListeners failed:', e);
    return () => {};
  }
}
