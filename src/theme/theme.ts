import { NativeModules, Platform } from 'react-native';
import { CornerStyle, SurfaceDepth, ThemeMode } from '../types/models';

export interface WallpaperPreset {
  id: string;
  name: string;
  heroTop: string;
  heroMid: string;
  heroGlow: string;
  darkHeroTop: string;
  darkHeroMid: string;
  darkHeroGlow: string;
  primaryLight: string;
  primaryDark: string;
  primaryDeep: string;
  primarySoftLight: string;
  primarySoftDark: string;
  swatch: [string, string];
}

export interface DynamicNativePalette {
  supported: boolean;
  heroTop?: string;
  heroMid?: string;
  heroGlow?: string;
  primaryLight?: string;
  primaryDark?: string;
  primaryDeep?: string;
  primarySoftLight?: string;
  primarySoftDark?: string;
  bgLight?: string;
  bgDark?: string;
  surfaceLight?: string;
  surfaceDark?: string;
}

export interface AppTheme {
  isDark: boolean;
  wallpaperId: string;
  wallpaperName: string;
  usingSystemWallpaper: boolean;

  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderStrong: string;

  text: string;
  textSec: string;
  muted: string;
  placeholder: string;

  heroTop: string;
  heroMid: string;
  heroGlow: string;

  primary: string;
  primaryDeep: string;
  primarySoft: string;
  primaryOn: string;

  accent: string;
  accentSoft: string;
  spend: string;
  spendSoft: string;
  warn: string;
  warnSoft: string;
  purple: string;
  purpleSoft: string;
  transfer: string;
  transferSoft: string;

  navBg: string;
  navBorder: string;
  navActiveBg: string;
  navActiveFg: string;
  navInactiveFg: string;

  txOutBg: string;
  txInBg: string;

  cardRadius: number;
  tileRadius: number;
  lipWidth: number;
}

export const FONTS = {
  heading: 'PlusJakartaSans_700Bold',
  headingExtra: 'PlusJakartaSans_800ExtraBold',
  headingSemi: 'PlusJakartaSans_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
};

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'system',
    name: 'Material You',
    heroTop: '#041236',
    heroMid: '#0A378A',
    heroGlow: '#2563EB',
    darkHeroTop: '#000000',
    darkHeroMid: '#07142E',
    darkHeroGlow: '#1D4ED8',
    primaryLight: '#0F47B8',
    primaryDark: '#60A5FA',
    primaryDeep: '#072973',
    primarySoftLight: '#E8F0FF',
    primarySoftDark: '#101B33',
    swatch: ['#000000', '#2563EB'],
  },
  {
    id: 'ember',
    name: 'Obsidian Glow',
    heroTop: '#1A0B05',
    heroMid: '#7C2D12',
    heroGlow: '#EA580C',
    darkHeroTop: '#000000',
    darkHeroMid: '#1C0B04',
    darkHeroGlow: '#C2410C',
    primaryLight: '#EA580C',
    primaryDark: '#FB923C',
    primaryDeep: '#9A3412',
    primarySoftLight: '#FFF0E6',
    primarySoftDark: '#261209',
    swatch: ['#000000', '#EA580C'],
  },
  {
    id: 'royal',
    name: 'Royal Blue',
    heroTop: '#041236',
    heroMid: '#0A378A',
    heroGlow: '#3B82F6',
    darkHeroTop: '#000000',
    darkHeroMid: '#061538',
    darkHeroGlow: '#1E40AF',
    primaryLight: '#0F47B8',
    primaryDark: '#60A5FA',
    primaryDeep: '#072973',
    primarySoftLight: '#E6F0FF',
    primarySoftDark: '#0D1B38',
    swatch: ['#041236', '#2563EB'],
  },
  {
    id: 'emerald',
    name: 'Mint Black',
    heroTop: '#03291F',
    heroMid: '#065F46',
    heroGlow: '#10B981',
    darkHeroTop: '#000000',
    darkHeroMid: '#051F17',
    darkHeroGlow: '#047857',
    primaryLight: '#059669',
    primaryDark: '#2EE6A6',
    primaryDeep: '#065F46',
    primarySoftLight: '#D1FAE5',
    primarySoftDark: '#09241B',
    swatch: ['#000000', '#10B981'],
  },
  {
    id: 'crimson',
    name: 'Sunset Red',
    heroTop: '#4A0902',
    heroMid: '#B52A08',
    heroGlow: '#F97316',
    darkHeroTop: '#000000',
    darkHeroMid: '#260804',
    darkHeroGlow: '#B91C1C',
    primaryLight: '#C2310A',
    primaryDark: '#FF6B57',
    primaryDeep: '#7C1D05',
    primarySoftLight: '#FFEDD5',
    primarySoftDark: '#290E0B',
    swatch: ['#4A0902', '#EA580C'],
  },
  {
    id: 'lilac',
    name: 'Amethyst',
    heroTop: '#1C093B',
    heroMid: '#4C1D95',
    heroGlow: '#9333EA',
    darkHeroTop: '#000000',
    darkHeroMid: '#180B2E',
    darkHeroGlow: '#6D28D9',
    primaryLight: '#7C3AED',
    primaryDark: '#C084FC',
    primaryDeep: '#4C1D95',
    primarySoftLight: '#EDE9FE',
    primarySoftDark: '#1E1136',
    swatch: ['#000000', '#9333EA'],
  },
  {
    id: 'slate',
    name: 'Pure Mono',
    heroTop: '#09090B',
    heroMid: '#18181B',
    heroGlow: '#3F3F46',
    darkHeroTop: '#000000',
    darkHeroMid: '#0C0C0E',
    darkHeroGlow: '#27272A',
    primaryLight: '#18181B',
    primaryDark: '#FFFFFF',
    primaryDeep: '#000000',
    primarySoftLight: '#E4E4E7',
    primarySoftDark: '#1D1D21',
    swatch: ['#000000', '#52525B'],
  },
];

export async function fetchNativeDynamicPalette(): Promise<DynamicNativePalette> {
  if (Platform.OS !== 'android') {
    return { supported: false };
  }
  try {
    const mod = NativeModules.DynamicColorModule;
    if (mod && typeof mod.getDynamicPalette === 'function') {
      const res = await mod.getDynamicPalette();
      if (res && res.supported) {
        return res as DynamicNativePalette;
      }
    }
  } catch {
    // Graceful fallback on API < 31
  }
  return { supported: false };
}

function getReadableOnColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#000000' : '#FFFFFF';
}

export function buildTheme(params: {
  wallpaperId: string;
  themeMode: ThemeMode;
  systemScheme: 'light' | 'dark' | null | undefined;
  surfaceDepth: SurfaceDepth;
  cornerStyle: CornerStyle;
  nativeDynamic: DynamicNativePalette;
}): AppTheme {
  const isDark =
    params.themeMode === 'dark' ||
    (params.themeMode === 'system' && params.systemScheme === 'dark');

  const preset =
    WALLPAPER_PRESETS.find((w) => w.id === params.wallpaperId) || WALLPAPER_PRESETS[0];

  const useNative = params.wallpaperId === 'system' && params.nativeDynamic.supported;

  // In Dark mode, anchor top gradient at TRUE PITCH BLACK (#000000) blooming into the Material You / preset glow!
  const heroTop = isDark
    ? '#000000'
    : (useNative && params.nativeDynamic.heroTop) || preset.heroTop;
  const heroMid = isDark
    ? (useNative && params.nativeDynamic.heroTop) || preset.darkHeroMid
    : (useNative && params.nativeDynamic.heroMid) || preset.heroMid;
  const heroGlow = isDark
    ? (useNative && params.nativeDynamic.heroMid) || preset.darkHeroGlow
    : (useNative && params.nativeDynamic.heroGlow) || preset.heroGlow;

  const primary = isDark
    ? (useNative && params.nativeDynamic.primaryDark) || preset.primaryDark
    : (useNative && params.nativeDynamic.primaryLight) || preset.primaryLight;

  const primaryDeep = (useNative && params.nativeDynamic.primaryDeep) || preset.primaryDeep;
  const primarySoft = isDark
    ? (useNative && params.nativeDynamic.primarySoftDark) || preset.primarySoftDark
    : (useNative && params.nativeDynamic.primarySoftLight) || preset.primarySoftLight;

  const primaryOn = getReadableOnColor(primary);

  const cardRadius =
    params.cornerStyle === 'sharp' ? 14 : params.cornerStyle === 'pill' ? 28 : 22;
  const tileRadius =
    params.cornerStyle === 'sharp' ? 12 : params.cornerStyle === 'pill' ? 22 : 18;
  const lipWidth = params.surfaceDepth === 'tactile' ? 3 : 0;

  return {
    isDark,
    wallpaperId: preset.id,
    wallpaperName: useNative ? 'Wallpaper Auto' : preset.name,
    usingSystemWallpaper: useNative,

    // TRUE DARK BLACK AMOLED palette instead of muted blue-gray!
    bg: isDark ? '#000000' : '#F4F5F7',
    surface: isDark ? '#0E0E11' : '#FFFFFF',
    surfaceAlt: isDark ? '#18181D' : '#ECEEF2',
    border: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(9, 9, 11, 0.08)',
    borderStrong: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(9, 9, 11, 0.16)',

    // High-contrast crisp neutral text tokens (zero muddy gray)
    text: isDark ? '#FFFFFF' : '#09090B',
    textSec: isDark ? '#D4D4D8' : '#3F3F46',
    muted: isDark ? '#8E8E98' : '#71717A',
    placeholder: isDark ? '#63636E' : '#A1A1AA',

    heroTop,
    heroMid,
    heroGlow,

    primary,
    primaryDeep,
    primarySoft,
    primaryOn,

    accent: isDark ? '#2EE6A6' : '#059669',
    accentSoft: isDark ? '#09261C' : '#D1FAE5',
    spend: isDark ? '#FF5C5C' : '#DC2626',
    spendSoft: isDark ? '#2B0D0E' : '#FEE2E2',
    warn: isDark ? '#FBBF24' : '#D97706',
    warnSoft: isDark ? '#291D07' : '#FEF3C7',
    purple: isDark ? '#C084FC' : '#7C3AED',
    purpleSoft: isDark ? '#1E1133' : '#EDE9FE',
    transfer: isDark ? '#38BDF8' : '#0284C7',
    transferSoft: isDark ? '#092233' : '#E0F2FE',

    navBg: isDark ? '#0D0D10' : '#FFFFFF',
    navBorder: isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(9, 9, 11, 0.08)',
    navActiveBg: isDark ? primary : '#09090B',
    navActiveFg: isDark ? primaryOn : '#FFFFFF',
    navInactiveFg: isDark ? '#71717A' : '#71717A',

    txOutBg: isDark ? 'rgba(255, 92, 92, 0.06)' : 'transparent',
    txInBg: isDark ? 'rgba(46, 230, 166, 0.07)' : 'transparent',

    cardRadius,
    tileRadius,
    lipWidth,
  };
}
