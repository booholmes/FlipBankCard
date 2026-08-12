import { Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import DemoScreen from './src/screens/DemoScreen';
import { Colors } from './src/theme';

export default function App() {
  const app = (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <DemoScreen />
    </SafeAreaProvider>
  );

  if (Platform.OS !== 'web') {
    return app;
  }

  // Everything below only ever runs on web; the native app renders `app` directly.
  return (
    <View style={styles.page}>
      <View style={styles.phone}>{app}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#1B1B1F',
  },
  phone: {
    width: 390,
    height: 844,
    maxWidth: '100%',
    maxHeight: '100%',
    borderRadius: 44,
    borderWidth: 8,
    borderColor: '#000000',
    backgroundColor: Colors.background,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.55,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 18 },
  },
});
