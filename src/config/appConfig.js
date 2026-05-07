import Config from 'react-native-config';

// Returns the app type sent to the backend via X-App-Type header.
// Matches legacy values: 'limited' (retail) | 'pro' (MasterG Pro APK)
export const getAppType = () => {
  return Config.APP_VARIANT === 'pro' ? 'pro' : 'limited';
};
