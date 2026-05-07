/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { initSentry } from './src/config/sentry';
import * as Sentry from '@sentry/react-native';
import { registerBackgroundHandler, registerTokenRefreshHandler } from './src/config/notifications';
import { getAppType } from './src/config/appConfig';
import Config from 'react-native-config';

console.log('[AppConfig] APP_VARIANT:', Config.APP_VARIANT);
console.log('[AppConfig] X-App-Type header will be:', getAppType());

initSentry();
registerBackgroundHandler();
registerTokenRefreshHandler();

AppRegistry.registerComponent(appName, () => Sentry.wrap(App));
