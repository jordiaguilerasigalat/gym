import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

export const Palette = {
  light: {
    text: '#11181C',
    textSecondary: '#5F6B73',
    background: '#F4F5F7',
    card: '#FFFFFF',
    border: '#E1E4E8',
    accent: '#E8590C',
    accentText: '#FFFFFF',
    success: '#2B8A3E',
    successBg: '#E6F4EA',
    warning: '#B35C00',
    warningBg: '#FFF3E0',
    danger: '#C92A2A',
    input: '#F1F3F5',
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#9BA1A6',
    background: '#0E0F11',
    card: '#1A1C1F',
    border: '#2C2F33',
    accent: '#FF7A2F',
    accentText: '#111111',
    success: '#51CF66',
    successBg: '#16301C',
    warning: '#FFB454',
    warningBg: '#33240F',
    danger: '#FF6B6B',
    input: '#25282C',
  },
} as const;

export type Colors = { [K in keyof typeof Palette.light]: string };

/** Aparença triada en Ajustos (automàtica = la del mòbil). */
export const ThemeChoice = createContext<'auto' | 'light' | 'dark'>('auto');

export function useScheme(): 'light' | 'dark' {
  const choice = useContext(ThemeChoice);
  const system = useColorScheme();
  if (choice !== 'auto') return choice;
  return system === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
  return Palette[useScheme()];
}

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const MaxContentWidth = 700;
