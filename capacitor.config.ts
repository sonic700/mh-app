import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mhwilds.idle',
  appName: '荒野狩猎终端',
  webDir: 'dist',
  android: {
    backgroundColor: '#0d0e11',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
