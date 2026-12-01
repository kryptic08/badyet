import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  BellRing,
  Calendar,
  ChevronRight,
  CreditCard,
  Download,
  EyeOff,
  Home,
  KeyRound,
  LayoutGrid,
  Lock,
  Palette,
  ShoppingBag,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { useBadyet } from '../context/BadyetContext';
import { FONTS, WALLPAPER_PRESETS } from '../theme/theme';
import { CornerStyle, ThemeMode } from '../types/models';
import { BadyetAppLogo } from '../components/VectorBadges';
import { ToggleSwitch } from '../components/ToggleSwitch';

export const SettingsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {
    theme,
    accounts,
    preferences,
    updatePreferences,
    openModal,
    showBanner,
    testNotificationNow,
  } = useBadyet();

  const renderSettingRow = (params: {
    icon: React.ReactNode;
    title: string;
    desc: string;
    right: React.ReactNode;
    onPress?: () => void;
    isFirst?: boolean;
  }) => (
    <Pressable
      onPress={params.onPress}
      disabled={!params.onPress}
      style={[
        styles.row,
        !params.isFirst && { borderTopWidth: 1, borderTopColor: theme.border },
      ]}
    >
      <View style={styles.rowLeft}>
        <View style={[styles.rowIcon, { backgroundColor: theme.primarySoft }]}>
          {params.icon}
        </View>
        <View style={styles.rowTextWrap}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>{params.title}</Text>
          <Text style={[styles.rowDesc, { color: theme.muted }]}>{params.desc}</Text>
        </View>
      </View>
      {params.right}
    </Pressable>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 102 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[theme.heroTop, theme.heroMid, theme.heroGlow]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.heroRow}>
          <View style={styles.heroIdentity}>
            <BadyetAppLogo size={46} heroTop={theme.heroTop} heroGlow={theme.heroGlow} />
            <View>
              <Text style={styles.heroTitle}>Make Badyet Yours</Text>
              <Text style={styles.heroSub}>
                {theme.wallpaperName} · {theme.isDark ? 'Dark' : 'Light'} · Offline SQLite
              </Text>
            </View>
          </View>
          <Pressable onPress={() => openModal({ kind: 'guide' })} style={styles.guideBtn}>
            <Text style={styles.guideBtnText}>Guide</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {/* 1. Appearance & Material You */}
        <View
          style={[
            styles.group,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Text style={[styles.groupHead, { color: theme.primary }]}>
            APPEARANCE &amp; MATERIAL YOU
          </Text>

          <View style={styles.paletteBlock}>
            <View style={styles.chipsWrap}>
              {WALLPAPER_PRESETS.map((wp) => {
                const active = preferences.wallpaperId === wp.id;
                return (
                  <Pressable
                    key={wp.id}
                    onPress={() => {
                      updatePreferences({ wallpaperId: wp.id });
                      showBanner(
                        wp.id === 'system'
                          ? 'Following Android Material You wallpaper'
                          : `Theme set to ${wp.name}`,
                        'info'
                      );
                    }}
                    style={[
                      styles.wpChip,
                      {
                        backgroundColor: active ? theme.primarySoft : theme.surfaceAlt,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={wp.swatch}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.swatchDot}
                    />
                    <Text style={[styles.wpChipText, { color: active ? theme.primary : theme.text }]}>
                      {wp.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* System / Light / Dark Mode */}
            <View style={[styles.segRow, { backgroundColor: theme.surfaceAlt }]}>
              {(['system', 'light', 'dark'] as ThemeMode[]).map((m) => {
                const active = preferences.themeMode === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => updatePreferences({ themeMode: m })}
                    style={[
                      styles.segItem,
                      active && { backgroundColor: theme.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: active ? theme.primary : theme.muted },
                      ]}
                    >
                      {m === 'system' ? 'System' : m === 'light' ? 'Light' : 'Dark'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Surface Depth & Corner Style */}
            <View style={styles.twoCol}>
              <Pressable
                onPress={() =>
                  updatePreferences({
                    surfaceDepth: preferences.surfaceDepth === 'sleek' ? 'tactile' : 'sleek',
                  })
                }
                style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <Sparkles size={14} color={theme.primary} />
                <Text style={[styles.miniBtnText, { color: theme.text }]}>
                  {preferences.surfaceDepth === 'sleek' ? 'Sleek Glass' : 'Tactile 3D'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  const next: CornerStyle =
                    preferences.cornerStyle === 'rounded'
                      ? 'pill'
                      : preferences.cornerStyle === 'pill'
                      ? 'sharp'
                      : 'rounded';
                  updatePreferences({ cornerStyle: next });
                }}
                style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <LayoutGrid size={14} color={theme.primary} />
                <Text style={[styles.miniBtnText, { color: theme.text }]}>
                  Corners:{' '}
                  {preferences.cornerStyle === 'sharp'
                    ? 'Crisp'
                    : preferences.cornerStyle === 'pill'
                    ? 'Soft Pill'
                    : 'Rounded'}
                </Text>
              </Pressable>
            </View>
          </View>

          {renderSettingRow({
            icon: <CreditCard size={16} color={theme.primary} />,
            title: 'Rich Colored Bank Cards',
            desc: 'Tint wallet tiles with bank brand colors',
            right: (
              <ToggleSwitch
                value={preferences.walletCardStyle === 'rich'}
                onValueChange={(v) =>
                  updatePreferences({ walletCardStyle: v ? 'rich' : 'clean' })
                }
                theme={theme}
              />
            ),
            onPress: () =>
              updatePreferences({
                walletCardStyle: preferences.walletCardStyle === 'rich' ? 'clean' : 'rich',
              }),
          })}

          {renderSettingRow({
            icon: <LayoutGrid size={16} color={theme.primary} />,
            title: 'Compact Wallet List',
            desc: 'Switch between 2-column grid and list rows',
            right: (
              <ToggleSwitch
                value={preferences.walletLayout === 'list'}
                onValueChange={(v) =>
                  updatePreferences({ walletLayout: v ? 'list' : 'grid' })
                }
                theme={theme}
              />
            ),
            onPress: () =>
              updatePreferences({
                walletLayout: preferences.walletLayout === 'list' ? 'grid' : 'list',
              }),
          })}

          {renderSettingRow({
            icon: <Text style={[styles.pesoGlyph, { color: theme.primary }]}>₱</Text>,
            title: 'Show Centavos (.00)',
            desc: 'Turn off for clean rounded peso display',
            right: (
              <ToggleSwitch
                value={preferences.showCentavos}
                onValueChange={(v) => updatePreferences({ showCentavos: v })}
                theme={theme}
              />
            ),
            onPress: () => updatePreferences({ showCentavos: !preferences.showCentavos }),
          })}
        </View>

        {/* 2. Layout & Ranking Order */}
        <View
          style={[
            styles.group,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Text style={[styles.groupHead, { color: theme.primary }]}>
            LAYOUT &amp; RANKING ORDER
          </Text>

          {renderSettingRow({
            isFirst: true,
            icon: <Home size={16} color={theme.primary} />,
            title: 'Home Sections Order',
            desc: `${preferences.homeSections.filter((s) => s.visible).length} of ${
              preferences.homeSections.length
            } sections visible`,
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'home_layout' }),
          })}

          {renderSettingRow({
            icon: <Wallet size={16} color={theme.primary} />,
            title: 'Rank Your Wallets',
            desc: `#1 Primary: ${accounts[0]?.name || 'None'}`,
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'wallet_rank' }),
          })}

          {renderSettingRow({
            icon: <ShoppingBag size={16} color={theme.primary} />,
            title: 'Quick-Log Category Ranking',
            desc:
              preferences.categoryRankMode === 'frequent'
                ? 'Sorted by most frequently used'
                : 'Using custom order',
            right: (
              <View style={[styles.badgeChip, { backgroundColor: theme.primarySoft }]}>
                <Text style={[styles.badgeChipText, { color: theme.primary }]}>
                  {preferences.categoryRankMode === 'frequent' ? 'Frequent' : 'Custom'}
                </Text>
              </View>
            ),
            onPress: () => {
              const next = preferences.categoryRankMode === 'frequent' ? 'custom' : 'frequent';
              updatePreferences({ categoryRankMode: next });
              showBanner(`Categories ranked by ${next === 'frequent' ? 'frequency' : 'custom order'}`, 'info');
            },
          })}
        </View>

        {/* 3. Reminders & Local Android Notifications */}
        <View
          style={[
            styles.group,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Text style={[styles.groupHead, { color: theme.primary }]}>
            NOTIFICATIONS &amp; DUE REMINDERS
          </Text>

          {renderSettingRow({
            isFirst: true,
            icon: <Bell size={16} color={theme.primary} />,
            title: 'Closest Bill Due Alerts',
            desc: 'Notify 1 day before and morning of due date',
            right: (
              <ToggleSwitch
                value={preferences.notificationsEnabled}
                onValueChange={(v) => updatePreferences({ notificationsEnabled: v })}
                theme={theme}
              />
            ),
            onPress: () =>
              updatePreferences({ notificationsEnabled: !preferences.notificationsEnabled }),
          })}

          {renderSettingRow({
            icon: <BellRing size={16} color={theme.primary} />,
            title: 'Daily 8 PM Check-In',
            desc: 'Gentle nightly reminder to log expenses',
            right: (
              <ToggleSwitch
                value={preferences.dailyReminderEnabled}
                onValueChange={(v) => updatePreferences({ dailyReminderEnabled: v })}
                theme={theme}
              />
            ),
            onPress: () =>
              updatePreferences({ dailyReminderEnabled: !preferences.dailyReminderEnabled }),
          })}

          {renderSettingRow({
            icon: <Zap size={16} color={theme.primary} />,
            title: 'Test Closest Due Notification',
            desc: 'Send a real Android notification in 2 seconds',
            right: (
              <View style={[styles.badgeChip, { backgroundColor: theme.primarySoft }]}>
                <Text style={[styles.badgeChipText, { color: theme.primary }]}>Send</Text>
              </View>
            ),
            onPress: testNotificationNow,
          })}
        </View>

        {/* 4. Budgets, Bills & Icon Creator */}
        <View
          style={[
            styles.group,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Text style={[styles.groupHead, { color: theme.primary }]}>
            BUDGETS, BILLS &amp; ICONS
          </Text>

          {renderSettingRow({
            isFirst: true,
            icon: <Calendar size={16} color={theme.primary} />,
            title: 'Payday & Cutoff Cycle',
            desc:
              preferences.cutoffMode === 'kinsenas'
                ? 'Kinsenas / Katapusan (15th & 30th)'
                : preferences.cutoffMode === 'monthly'
                ? 'Monthly Calendar (1st–End)'
                : `Custom Cutoff (Every ${preferences.customCutoffDay}th)`,
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'payday_cycle' }),
          })}

          {renderSettingRow({
            icon: <Zap size={16} color={theme.primary} />,
            title: 'Bill Auto-Pay Rules',
            desc: 'Choose ask-wallet-each-time or fast-pay',
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'autopay_rules' }),
          })}

          {renderSettingRow({
            icon: <Palette size={16} color={theme.primary} />,
            title: 'Icon Creator (Banks & Categories)',
            desc: 'Craft Lucide vector or letter monogram badges',
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'icon_creator', target: 'bank' }),
          })}
        </View>

        {/* 5. Privacy, Security & Backup */}
        <View
          style={[
            styles.group,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderBottomWidth: 1 + theme.lipWidth,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Text style={[styles.groupHead, { color: theme.primary }]}>
            PRIVACY, SECURITY &amp; BACKUP
          </Text>

          {renderSettingRow({
            isFirst: true,
            icon: <Lock size={16} color={theme.primary} />,
            title: 'PIN & Biometric Lock',
            desc: 'Require fingerprint or 4-digit PIN on launch',
            right: (
              <ToggleSwitch
                value={preferences.appLockEnabled}
                onValueChange={(v) => updatePreferences({ appLockEnabled: v })}
                theme={theme}
              />
            ),
            onPress: () => updatePreferences({ appLockEnabled: !preferences.appLockEnabled }),
          })}

          {renderSettingRow({
            icon: <KeyRound size={16} color={theme.primary} />,
            title: 'Change 4-Digit PIN',
            desc: 'Default PIN is 1234 until customized',
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'set_pin' }),
          })}

          {renderSettingRow({
            icon: <EyeOff size={16} color={theme.primary} />,
            title: 'Mask Balances on Launch',
            desc: 'Start hidden when opening in public places',
            right: (
              <ToggleSwitch
                value={preferences.maskOnLaunch}
                onValueChange={(v) => updatePreferences({ maskOnLaunch: v })}
                theme={theme}
              />
            ),
            onPress: () => updatePreferences({ maskOnLaunch: !preferences.maskOnLaunch }),
          })}

          {renderSettingRow({
            icon: <Download size={16} color={theme.primary} />,
            title: 'Backup, Restore & Export',
            desc: 'Save JSON backup, export CSV, or clear data',
            right: <ChevronRight size={18} color={theme.muted} />,
            onPress: () => openModal({ kind: 'backup' }),
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTitle: { fontFamily: FONTS.headingExtra, fontSize: 19, color: '#FFFFFF' },
  heroSub: { fontFamily: FONTS.bodyMedium, fontSize: 11.5, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
  guideBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  guideBtnText: { fontFamily: FONTS.bodyBold, fontSize: 11.5, color: '#FFFFFF' },

  body: { paddingHorizontal: 16, paddingTop: 14, gap: 14 },
  group: { borderWidth: 1, overflow: 'hidden' },
  groupHead: {
    fontFamily: FONTS.headingExtra,
    fontSize: 11,
    letterSpacing: 0.8,
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 8,
  },
  paletteBlock: { paddingHorizontal: 15, paddingBottom: 14, gap: 10 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  wpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1.5,
  },
  swatchDot: { width: 13, height: 13, borderRadius: 4 },
  wpChipText: { fontFamily: FONTS.bodyBold, fontSize: 11.5 },
  segRow: { flexDirection: 'row', padding: 4, borderRadius: 13, gap: 4 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segText: { fontFamily: FONTS.heading, fontSize: 12 },
  twoCol: { flexDirection: 'row', gap: 8 },
  miniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
  },
  miniBtnText: { fontFamily: FONTS.bodyBold, fontSize: 11.5 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pesoGlyph: { fontFamily: FONTS.headingExtra, fontSize: 16 },
  rowTextWrap: { flex: 1 },
  rowTitle: { fontFamily: FONTS.bodyBold, fontSize: 13.5 },
  rowDesc: { fontFamily: FONTS.bodyMedium, fontSize: 11, marginTop: 1 },
  badgeChip: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 99 },
  badgeChipText: { fontFamily: FONTS.heading, fontSize: 11 },
});
