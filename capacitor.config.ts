import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.alife.os',
  appName: 'ALIFE OS',
  webDir: 'dist',
  backgroundColor: '#000000',
  ios: {
    backgroundColor: '#000000',
    contentInset: 'never',
    preferredContentMode: 'mobile'
  },
  plugins: {
    CapacitorUpdater: {
      autoUpdate: false,
      resetWhenUpdate: true,
      statsUrl: ''
    }
  }
};

export default config;
