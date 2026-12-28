import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.kelsasetu.app',
  appName: 'KelsaSetu',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
