import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import {
  Briefcase,
  Bus,
  Coffee,
  CreditCard,
  Gamepad2,
  Heart,
  Home,
  Landmark,
  PiggyBank,
  ShoppingBag,
  Smartphone,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { IconKind } from '../types/models';
import { FONTS } from '../theme/theme';

export const BadyetAppLogo: React.FC<{
  size?: number;
  heroTop?: string;
  heroGlow?: string;
  circle?: boolean;
}> = ({ size = 36, heroTop = '#041236', heroGlow = '#2563EB', circle = false }) => {
  const rx = circle ? 32 : 16;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="badyetLogoBg" x1="2" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={heroTop} />
          <Stop offset="1" stopColor={heroGlow} />
        </LinearGradient>
      </Defs>
      <Rect x="2" y="2" width="60" height="60" rx={rx} fill="url(#badyetLogoBg)" />
      <Rect x="15" y="13" width="34" height="15" rx="5" rotation={-6} origin="15, 13" fill="#34D399" />
      <Rect x="12" y="19" width="40" height="29" rx="9" fill="#FFFFFF" />
      <Rect x="38" y="28.5" width="15" height="10" rx="5" fill="#041236" />
      <Circle cx="43.5" cy="33.5" r="2.3" fill="#FACC15" />
      <Path
        d="M20.5 40.5V25.5H27.1C30.2 25.5 32.1 27.2 32.1 30C32.1 32.8 30.2 34.5 27.1 34.5H23.7V40.5H20.5ZM23.7 31.8H26.8C28.1 31.8 28.8 31.1 28.8 30C28.8 28.9 28.1 28.2 26.8 28.2H23.7V31.8ZM18.4 28.6H33.1V30.3H18.4V28.6ZM18.4 31.5H33.1V33.2H18.4V31.5Z"
        fill="#041236"
      />
    </Svg>
  );
};

export const LUCIDE_ICON_KEYS = [
  'landmark',
  'wallet',
  'card',
  'smartphone',
  'piggy',
  'food',
  'bus',
  'home',
  'bolt',
  'coffee',
  'bag',
  'heart',
  'work',
  'game',
] as const;

export const PRESET_BANK_KEYS = ['maribank', 'gcash', 'atome', 'cash', 'maya', 'gotyme', 'bpi'] as const;

export function renderLucideGlyph(key: string, size: number, color: string) {
  const props = { size, color, strokeWidth: 2.2 };
  switch (key) {
    case 'landmark':
      return <Landmark {...props} />;
    case 'card':
      return <CreditCard {...props} />;
    case 'smartphone':
      return <Smartphone {...props} />;
    case 'piggy':
      return <PiggyBank {...props} />;
    case 'food':
      return <Utensils {...props} />;
    case 'bus':
      return <Bus {...props} />;
    case 'home':
      return <Home {...props} />;
    case 'bolt':
      return <Zap {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'bag':
      return <ShoppingBag {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'work':
      return <Briefcase {...props} />;
    case 'game':
      return <Gamepad2 {...props} />;
    default:
      return <Wallet {...props} />;
  }
}

function renderPresetBankSvg(key: string, size: number) {
  switch (key) {
    case 'maribank':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Defs>
            <LinearGradient id="mbG" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FF7A00" />
              <Stop offset="1" stopColor="#DC3800" />
            </LinearGradient>
          </Defs>
          <Rect width="44" height="44" rx="13" fill="url(#mbG)" />
          <Path
            d="M9 30V15L16.5 24L22 16.5L27.5 24L35 15V30H30.5V22.5L27.5 26.5L22 20L16.5 26.5L13.5 22.5V30H9Z"
            fill="#FFFFFF"
          />
          <Circle cx="34" cy="11" r="3.4" fill="#FDE047" />
        </Svg>
      );
    case 'gcash':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Defs>
            <LinearGradient id="gcG" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#008BFF" />
              <Stop offset="1" stopColor="#0051D1" />
            </LinearGradient>
          </Defs>
          <Rect width="44" height="44" rx="13" fill="url(#gcG)" />
          <Path
            d="M23 13C17.5 13 13 17 13 22C13 27 17.5 31 23 31C27.4 31 30.8 28.3 31.4 24.5H23V20.8H35.5V22.5C35.5 29.8 30.1 35 23 35C15.4 35 9 29.2 9 22C9 14.8 15.4 9 23 9C26.9 9 30.3 10.6 32.7 13.1L29.5 16C27.9 14.2 25.6 13 23 13Z"
            fill="#FFFFFF"
          />
        </Svg>
      );
    case 'atome':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Rect width="44" height="44" rx="13" fill="#111827" />
          <Path
            d="M22 10L33 33H27.6L25.4 28H18.6L16.4 33H11L22 10ZM22 17.8L19.9 23.6H24.1L22 17.8Z"
            fill="#D4FF00"
          />
          <Rect x="29" y="10" width="5" height="5" rx="1.5" fill="#D4FF00" />
        </Svg>
      );
    case 'cash':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Defs>
            <LinearGradient id="caG" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#10B981" />
              <Stop offset="1" stopColor="#047857" />
            </LinearGradient>
          </Defs>
          <Rect width="44" height="44" rx="13" fill="url(#caG)" />
          <Rect
            x="8"
            y="13"
            width="28"
            height="18"
            rx="4"
            fill="#FFFFFF"
            fillOpacity={0.18}
            stroke="#FFFFFF"
            strokeWidth="2.1"
          />
          <SvgText
            x="22"
            y="27"
            textAnchor="middle"
            fill="#FFFFFF"
            fontWeight="800"
            fontSize="14"
          >
            ₱
          </SvgText>
        </Svg>
      );
    case 'maya':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Rect width="44" height="44" rx="13" fill="#0B1320" />
          <Path
            d="M10 31V13H15.2L22 22.8L28.8 13H34V31H29.2V20.5L22 30.2L14.8 20.5V31H10Z"
            fill="#00E073"
          />
        </Svg>
      );
    case 'gotyme':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Defs>
            <LinearGradient id="gtG" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#06B6D4" />
              <Stop offset="1" stopColor="#0D9488" />
            </LinearGradient>
          </Defs>
          <Rect width="44" height="44" rx="13" fill="url(#gtG)" />
          <Circle cx="22" cy="22" r="10.5" stroke="#FFFFFF" strokeWidth="3" />
          <Path d="M22 16V22L26.5 24.5" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" />
        </Svg>
      );
    case 'bpi':
      return (
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Rect width="44" height="44" rx="13" fill="#B91C1C" />
          <Path
            d="M11 32H33M14 28V19M20 28V19M24 28V19M30 28V19M11 17L22 11L33 17H11Z"
            stroke="#FEF3C7"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    default:
      return null;
  }
}

export const ItemBadge: React.FC<{
  iconKind: IconKind;
  iconVal: string;
  colorHex: string;
  size?: number;
}> = ({ iconKind, iconVal, colorHex, size = 36 }) => {
  if (iconKind === 'preset') {
    const preset = renderPresetBankSvg(iconVal, size);
    if (preset) return preset;
  }

  const radius = Math.round(size * 0.3);
  if (iconKind === 'letter') {
    const letters = (iconVal || 'B').slice(0, 2).toUpperCase();
    return (
      <View
        style={[
          styles.customBadge,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colorHex || '#0F47B8',
          },
        ]}
      >
        <Text
          style={[
            styles.letterText,
            { fontSize: letters.length > 1 ? Math.round(size * 0.36) : Math.round(size * 0.44) },
          ]}
        >
          {letters}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.customBadge,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colorHex || '#0F47B8',
        },
      ]}
    >
      {renderLucideGlyph(iconVal, Math.round(size * 0.5), '#FFFFFF')}
    </View>
  );
};

const styles = StyleSheet.create({
  customBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  letterText: {
    color: '#FFFFFF',
    fontFamily: FONTS.headingExtra,
    letterSpacing: -0.4,
  },
});
