import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const PIN_KEY = 'badyet_user_pin_v1';

export async function getStoredPin(): Promise<string> {
  if (Platform.OS === 'web') return '1234';
  try {
    const val = await SecureStore.getItemAsync(PIN_KEY);
    return val || '1234';
  } catch {
    return '1234';
  }
}

export async function saveUserPin(pin: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(PIN_KEY, pin);
  } catch {
    // ignore storage fallback errors
  }
}

export async function hasStoredCustomPin(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const val = await SecureStore.getItemAsync(PIN_KEY);
    return !!val;
  } catch {
    return false;
  }
}

export async function canUseBiometrics(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && enrolled;
  } catch {
    return false;
  }
}

export async function promptBiometricUnlock(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Badyet',
      cancelLabel: 'Use PIN',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}
