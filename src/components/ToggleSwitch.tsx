import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AppTheme } from '../theme/theme';

export const ToggleSwitch: React.FC<{
  value: boolean;
  onValueChange: (next: boolean) => void;
  theme: AppTheme;
}> = ({ value, onValueChange, theme }) => {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onValueChange(!value);
      }}
      style={[
        styles.track,
        {
          backgroundColor: value ? theme.primary : theme.borderStrong,
        },
      ]}
      hitSlop={6}
    >
      <View
        style={[
          styles.knob,
          {
            transform: [{ translateX: value ? 18 : 0 }],
          },
        ]}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  track: {
    width: 46,
    height: 28,
    borderRadius: 99,
    padding: 3,
    justifyContent: 'center',
  },
  knob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
});
