import {
  getCrashlytics,
  setCrashlyticsCollectionEnabled,
  setUserId,
  setAttributes,
  log,
  recordError as firebaseRecordError,
} from '@react-native-firebase/crashlytics';
import { getApps } from '@react-native-firebase/app';

function getSafeCrashlytics() {
  if (getApps().length === 0) {
    return null;
  }
  return getCrashlytics();
}

export function initCrashlytics() {
  try {
    const crash = getSafeCrashlytics();
    if (!crash || __DEV__) return;
    setCrashlyticsCollectionEnabled(getCrashlytics(), true);
  } catch (e) {
    console.warn('[Crashlytics] initCrashlytics failed:', e);
  }
}

export async function setCrashlyticsUser(retailerId: string, appVersion: string) {
  try {
    const crash = getSafeCrashlytics();
    if (!crash || __DEV__) return;
    await setUserId(getCrashlytics(), String(retailerId));
    await setAttributes(getCrashlytics(), { vendor_id: String(retailerId), app_version: appVersion });
  } catch (e) {
    console.warn('[Crashlytics] setCrashlyticsUser failed:', e);
  }
}

export async function clearCrashlyticsUser() {
  try {
    const crash = getSafeCrashlytics();
    if (!crash || __DEV__) return;
    await setUserId(getCrashlytics(), '');
    await setAttributes(getCrashlytics(), { vendor_id: '', app_version: '' });
  } catch (e) {
    console.warn('[Crashlytics] clearCrashlyticsUser failed:', e);
  }
}

export function recordError(error: Error, context?: Record<string, string>) {
  try {
    const crash = getSafeCrashlytics();
    if (!crash || __DEV__) return;

    if (context) {
      log(getCrashlytics(), JSON.stringify(context));
    }
    firebaseRecordError(getCrashlytics(), error);
  } catch (e) {
    console.warn('[Crashlytics] recordError failed:', e);
  }
}
