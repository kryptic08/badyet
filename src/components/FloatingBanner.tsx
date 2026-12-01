import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, CheckCircle2, Info, RotateCcw, X } from 'lucide-react-native';
import { BannerNotice } from '../types/models';
import { AppTheme, FONTS } from '../theme/theme';

interface FloatingBannerProps {
  banner: BannerNotice | null;
  theme: AppTheme;
  onDismiss: () => void;
}

export const FloatingBanner: React.FC<FloatingBannerProps> = ({
  banner,
  theme,
  onDismiss,
}) => {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-24)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (banner) {
      translateY.setValue(-20);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 18,
          stiffness: 220,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [banner, opacity, translateY]);

  if (!banner) return null;

  const toneColor =
    banner.tone === 'success'
      ? theme.accent
      : banner.tone === 'warning'
      ? theme.warn
      : banner.tone === 'danger'
      ? theme.spend
      : theme.primary;

  const toneSoft =
    banner.tone === 'success'
      ? theme.accentSoft
      : banner.tone === 'warning'
      ? theme.warnSoft
      : banner.tone === 'danger'
      ? theme.spendSoft
      : theme.primarySoft;

  const StatusIcon =
    banner.tone === 'success'
      ? CheckCircle2
      : banner.tone === 'warning' || banner.tone === 'danger'
      ? AlertTriangle
      : Info;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: insets.top + 10,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderStrong,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: toneSoft }]}>
          <StatusIcon size={16} color={toneColor} strokeWidth={2.4} />
        </View>

        <Text style={[styles.message, { color: theme.text }]} numberOfLines={2}>
          {banner.message}
        </Text>

        {banner.undoAction ? (
          <Pressable
            onPress={() => {
              const fn = banner.undoAction;
              onDismiss();
              if (fn) fn();
            }}
            style={[styles.undoBtn, { backgroundColor: theme.primarySoft }]}
          >
            <RotateCcw size={12} color={theme.primary} strokeWidth={2.5} />
            <Text style={[styles.undoText, { color: theme.primary }]}>Undo</Text>
          </Pressable>
        ) : (
          <Pressable onPress={onDismiss} hitSlop={8} style={styles.closeHit}>
            <X size={14} color={theme.muted} strokeWidth={2.4} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 90,
    alignItems: 'center',
  },
  pill: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12.5,
    lineHeight: 17,
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
  },
  undoText: {
    fontFamily: FONTS.heading,
    fontSize: 11.5,
  },
  closeHit: {
    padding: 4,
  },
});
