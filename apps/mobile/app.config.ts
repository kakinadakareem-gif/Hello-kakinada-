import type { ExpoConfig } from 'expo/config'
export default { name: 'Hello Kakinada', slug: 'hello-kakinada', scheme: 'hellokakinada', version: '2.0.0', orientation: 'portrait', icon: './assets/icon.png',
  /* Confirm the existing Play Store package name before the first build: an update must use the same one. */
  android: { package: process.env.ANDROID_PACKAGE ?? 'in.hellokakinada.app', adaptiveIcon: { foregroundImage: './assets/adaptive.png', backgroundColor: '#0a66ab' }, blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.CAMERA', 'android.permission.SYSTEM_ALERT_WINDOW', 'android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE'] },
  ios: { bundleIdentifier: process.env.IOS_BUNDLE_ID ?? 'in.hellokakinada.app', supportsTablet: true, config: { usesNonExemptEncryption: false } },
  web: { output: 'single', bundler: 'metro' },
  plugins: ['expo-router', ['expo-secure-store', { faceIDPermission: false }], 'expo-font', 'expo-notifications', ['expo-splash-screen', { image: './assets/adaptive.png', backgroundColor: '#0a66ab', imageWidth: 180 }], ['expo-image-picker', { photosPermission: 'Hello Kakinada uses your photos only when you add them to a listing.', cameraPermission: false, microphonePermission: false }]],
  extra: { eas: { projectId: process.env.EAS_PROJECT_ID } } } satisfies ExpoConfig
