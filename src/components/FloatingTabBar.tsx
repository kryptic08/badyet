import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PieChart, Plus, ReceiptText, SlidersHorizontal, Wallet } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { TabId } from '../types/models';
import { AppTheme, FONTS } from '../theme/theme';

interface FloatingTabBarProps {
  activeTab: TabId;
  theme: AppTheme;
  onSelectTab: (tab: TabId) => void;
  onPressAdd: () => void;
}

export const FloatingTabBar: React.FC<FloatingTabBarProps> = ({
  activeTab,
  theme,
  onSelectTab,
  onPressAdd,
}) => {
  const insets = useSafeAreaInsets();

  const renderTab = (
    id: TabId,
    label: string,
    IconComponent: React.ComponentType<{ size: number; color: string; strokeWidth?: number }>
  ) => {
    const active = activeTab === id;
    const fg = active ? theme.primary : theme.navInactiveFg;
    return (
      <Pressable
        key={id}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onSelectTab(id);
        }}
        style={styles.tabBtn}
      >
        <View
          style={[
            styles.iconPill,
            active && { backgroundColor: theme.primarySoft },
          ]}
        >
          <IconComponent size={20} color={fg} strokeWidth={active ? 2.4 : 2} />
        </View>
        <Text
          style={[
            styles.label,
            {
              color: fg,
              fontFamily: active ? FONTS.heading : FONTS.bodyMedium,
            },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outer,
        {
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          {
            backgroundColor: theme.navBg,
            borderColor: theme.navBorder,
          },
        ]}
      >
        {renderTab('home', 'Home', Wallet)}
        {renderTab('budget', 'Budget', PieChart)}

        <View style={styles.centerSlot}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onPressAdd();
            }}
            style={({ pressed }) => [
              styles.fab,
              {
                backgroundColor: theme.primary,
                borderColor: theme.navBg,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            <Plus size={25} color={theme.primaryOn} strokeWidth={2.8} />
          </Pressable>
        </View>

        {renderTab('activity', 'Activity', ReceiptText)}
        {renderTab('more', 'More', SlidersHorizontal)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 0,
    zIndex: 40,
  },
  dock: {
    height: 68,
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
  },
  tabBtn: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
  centerSlot: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 20,
    marginTop: -22,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
});
