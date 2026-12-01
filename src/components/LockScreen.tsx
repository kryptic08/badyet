import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Delete, Fingerprint } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { AppTheme, FONTS } from '../theme/theme';
import { BadyetAppLogo } from './VectorBadges';
import {
  canUseBiometrics,
  getStoredPin,
  promptBiometricUnlock,
} from '../services/security';

export const LockScreen: React.FC<{
  theme: AppTheme;
  onUnlock: () => void;
}> = ({ theme, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [bioReady, setBioReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const ok = await canUseBiometrics();
      if (!mounted) return;
      setBioReady(ok);
      if (ok) {
        const success = await promptBiometricUnlock();
        if (success && mounted) onUnlock();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [onUnlock]);

  const handleDigit = async (digit: string) => {
    Haptics.selectionAsync().catch(() => {});
    setError('');
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      const expected = await getStoredPin();
      if (next === expected) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onUnlock();
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setError('Incorrect PIN (default is 1234 unless changed)');
        setPin('');
      }
    }
  };

  const handleBio = async () => {
    const ok = await promptBiometricUnlock();
    if (ok) onUnlock();
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.top}>
        <BadyetAppLogo size={64} heroTop={theme.heroTop} heroGlow={theme.heroGlow} />
        <Text style={[styles.title, { color: theme.text }]}>Unlock Badyet</Text>
        <Text style={[styles.sub, { color: theme.muted }]}>
          Enter your 4-digit PIN or use biometrics
        </Text>

        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  borderColor: theme.primary,
                  backgroundColor: i < pin.length ? theme.primary : 'transparent',
                },
              ]}
            />
          ))}
        </View>
        {error ? (
          <Text style={[styles.error, { color: theme.spend }]}>{error}</Text>
        ) : (
          <View style={{ height: 18 }} />
        )}
      </View>

      <View style={styles.pad}>
        {keys.map((k) => {
          if (k === 'bio') {
            return (
              <Pressable
                key={k}
                disabled={!bioReady}
                onPress={handleBio}
                style={[
                  styles.key,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: bioReady ? 1 : 0.35,
                  },
                ]}
              >
                <Fingerprint size={24} color={theme.primary} />
              </Pressable>
            );
          }
          if (k === 'del') {
            return (
              <Pressable
                key={k}
                onPress={() => setPin((p) => p.slice(0, -1))}
                style={[styles.key, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Delete size={22} color={theme.textSec} />
              </Pressable>
            );
          }
          return (
            <Pressable
              key={k}
              onPress={() => handleDigit(k)}
              style={({ pressed }) => [
                styles.key,
                {
                  backgroundColor: pressed ? theme.primarySoft : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.keyText, { color: theme.text }]}>{k}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingVertical: 32,
  },
  top: {
    alignItems: 'center',
    marginTop: 28,
  },
  title: {
    fontFamily: FONTS.headingExtra,
    fontSize: 22,
    marginTop: 16,
  },
  sub: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
    marginTop: 6,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 26,
    marginBottom: 12,
  },
  dot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2,
  },
  error: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    textAlign: 'center',
  },
  pad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 20,
  },
  key: {
    width: '30.5%',
    height: 62,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: FONTS.headingExtra,
    fontSize: 22,
  },
});
