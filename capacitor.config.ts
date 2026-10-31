import type { CapacitorConfig } from '@capacitor/cli';

// The native shell loads the canonical published site, so web updates reach the
// app without a store release. Native changes (icon, permissions) need a new build.
const config: CapacitorConfig = {
  appId: 'com.isarorostudio.isabot',
  appName: 'IsaHaven',
  webDir: 'public',
  server: { url: 'https://isarorostudio.com', cleartext: false },
  android: { allowMixedContent: false },
  ios: { contentInset: 'always' },
};

export default config;
