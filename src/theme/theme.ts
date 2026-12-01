import { NativeModules, Platform } from 'react-native';
import { CornerStyle, SurfaceDepth, ThemeMode } from '../types/models';

export interface WallpaperPreset {
  id: string;
  name: string;
  heroTop: string;
  heroMid: string;
  heroGlow: string;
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
    heroGlow: '#3B82F6',
    primaryLight: '#0F47B8',
    primaryDark: '#7EB6FF',
    primaryDeep: '#072973',
    primarySoftLight: '#E6F0FF',
    primarySoftDark: '#1A2A48',
    swatch: ['#0A378A', '#3B82F6'],
  },
  {
    id: 'royal',
    name: 'Royal Blue',
    heroTop: '#041236',
    heroMid: '#0A378A',
    heroGlow: '#3B82F6',
    primaryLight: '#0F47B8',
    primaryDark: '#60A5FA',
    primaryDeep: '#072973',
    primarySoftLight: '#E6F0FF',
    primarySoftDark: '#182848',
    swatch: ['#041236', '#2563EB'],
  },
  {
    id: 'crimson',
    name: 'Sunset Red',
    heroTop: '#4A0902',
    heroMid: '#B52A08',
    heroGlow: '#FB923C',
    primaryLight: '#C2310A',
    primaryDark: '#FDBA74',
    primaryDeep: '#7C1D05',
    primarySoftLight: '#FFEDD5',
    primarySoftDark: '#3A1E15',
    swatch: ['#5A0B02', '#EA580C'],
  },
  {
    id: 'ember',
    name: 'Obsidian',
    heroTop: '#0E0B0A',
    heroMid: '#2D160B',
    heroGlow: '#EA580C',
    primaryLight: '#EA580C',
    primaryDark: '#FB923C',
    primaryDeep: '#9A3412',
    primarySoftLight: '#FFF0E6',
    primarySoftDark: '#341D12',
    swatch: ['#120C09', '#EA580C'],
  },
  {
    id: 'emerald',
    name: 'Emerald',
    heroTop: '#03291F',
    heroMid: '#065F46',
    heroGlow: '#34D399',
    primaryLight: '#059669',
    primaryDark: '#6EE7B7',
    primaryDeep: '#065F46',
    primarySoftLight: '#D1FAE5',
    primarySoftDark: '#133126',
    swatch: ['#032B21', '#10B981'],
  },
  {
    id: 'lilac',
    name: 'Amethyst',
    heroTop: '#1C093B',
    heroMid: '#4C1D95',
    heroGlow: '#A855F7',
    primaryLight: '#7C3AED',
    primaryDark: '#C4B5FD',
    primaryDeep: '#4C1D95',
    primarySoftLight: '#EDE9FE',
    primarySoftDark: '#2A1D45',
    swatch: ['#1F0B42', '#9333EA'],
  },
  {
    id: 'slate',
    name: 'Graphite',
    heroTop: '#09090B',
    heroMid: '#1F242D',
    heroGlow: '#64748B',
    primaryLight: '#18181B',
    primaryDark: '#E4E4E7',
    primaryDeep: '#09090B',
    primarySoftLight: '#E4E4E7',
    primarySoftDark: '#27272A',
    swatch: ['#09090B', '#52525B'],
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
    // Gracefully fall back on API < 31 or unsupported OEM ROMs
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
  return luminance > 0.62 ? '#0B1220' : '#FFFFFF';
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

  const heroTop = (useNative && params.nativeDynamic.heroTop) || preset.heroTop;
  const heroMid = (useNative && params.nativeDynamic.heroMid) || preset.heroMid;
  const heroGlow = (useNative && params.nativeDynamic.heroGlow) || preset.heroGlow;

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

    bg: isDark
      ? (useNative && params.nativeDynamic.bgDark) || '#090C14'
      : (useNative && params.nativeDynamic.bgLight) || '#F2F4F8',
    surface: isDark
      ? (useNative && params.nativeDynamic.surfaceDark) || '#131824'
      : (useNative && params.nativeDynamic.surfaceLight) || '#FFFFFF',
    surfaceAlt: isDark ? '#1D2435' : '#EAEFF6',
    border: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.08)',
    borderStrong: isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(15, 23, 42, 0.16)',

    // Explicit high-contrast text tokens guaranteed readable in both Light & Dark modes
    text: isDark ? '#F8FAFC' : '#0B1220',
    textSec: isDark ? '#CBD5E1' : '#334155',
    muted: isDark ? '#94A3B8' : '#64748B',
    placeholder: isDark ? '#64748B' : '#94A3B8',

    heroTop,
    heroMid,
    heroGlow,

    primary,
    primaryDeep,
    primarySoft,
    primaryOn,

    accent: isDark ? '#34D399' : '#059669',
    accentSoft: isDark ? '#103125' : '#D1FAE5',
    spend: isDark ? '#F87171' : '#DC2626',
    spendSoft: isDark ? '#3B181B' : '#FEE2E2',
    warn: isDark ? '#FBBF24' : '#D97706',
    warnSoft: isDark ? '#3A2A12' : '#FEF3C7',
    purple: isDark ? '#C084FC' : '#7C3AED',
    purpleSoft: isDark ? '#2B1B45' : '#EDE9FE',
    transfer: isDark ? '#38BDF8' : '#0284C7',
    transferSoft: isDark ? '#102C42' : '#E0F2FE',

    navBg: isDark ? '#151B28' : '#FFFFFF',
    navBorder: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)',
    navActiveBg: isDark ? primary : '#0B1220',
    navActiveFg: isDark ? primaryOn : '#FFFFFF',
    navInactiveFg: isDark ? '#94A3B8' : '#64748B',

    txOutBg: isDark ? 'rgba(248, 113, 113, 0.08)' : 'transparent',
    txInBg: isDark ? 'rgba(52, 211, 153, 0.09)' : 'transparent',

    cardRadius,
    tileRadius,
    lipWidth,
  };
}
