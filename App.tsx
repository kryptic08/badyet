import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { BadyetProvider, useBadyet } from './src/context/BadyetContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { BudgetScreen } from './src/screens/BudgetScreen';
import { LogScreen } from './src/screens/LogScreen';
import { ActivityScreen } from './src/screens/ActivityScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { FloatingTabBar } from './src/components/FloatingTabBar';
import { FloatingBanner } from './src/components/FloatingBanner';
import { BadyetModals } from './src/components/BadyetModals';
import { LockScreen } from './src/components/LockScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

const AppShell: React.FC = () => {
  const {
    ready,
    isLocked,
    unlockApp,
    theme,
    activeTab,
    setActiveTab,
    openLogWith,
    banner,
    dismissBanner,
  } = useBadyet();

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: theme.heroTop }]}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  if (isLocked) {
    return (
      <>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <LockScreen theme={theme} onUnlock={unlockApp} />
      </>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar style="light" />
      <View style={styles.screenArea}>
        {activeTab === 'home' ? <HomeScreen /> : null}
        {activeTab === 'budget' ? <BudgetScreen /> : null}
        {activeTab === 'log' ? <LogScreen /> : null}
        {activeTab === 'activity' ? <ActivityScreen /> : null}
        {activeTab === 'more' ? <SettingsScreen /> : null}
      </View>

      <FloatingTabBar
        activeTab={activeTab}
        theme={theme}
        onSelectTab={setActiveTab}
        onPressAdd={() => openLogWith({ mode: 'expense' })}
      />

      <FloatingBanner banner={banner} theme={theme} onDismiss={dismissBanner} />
      <BadyetModals />
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <BadyetProvider>
        <AppShell />
      </BadyetProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screenArea: { flex: 1 },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
