import {useEffect,useState} from 'react';
import {useColorScheme} from 'react-native';
import {secureStorage} from './secure-storage';
import {APPEARANCE_KEY,type Appearance} from './i18n';
import {themes,type Theme} from './theme';

export function parseAppearance(value: string | null | undefined): Appearance {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function resolveTheme(appearance: Appearance, scheme: 'light' | 'dark' | null | undefined): Theme {
  if (appearance === 'light') return themes.light;
  if (appearance === 'dark') return themes.dark;
  return scheme === 'dark' ? themes.dark : themes.light;
}

export function isDarkTheme(theme: Theme): boolean {
  return theme.surface === themes.dark.surface;
}

/** Appearance setting, persisted on the device and resolved against the OS scheme. */
export function useAppearancePreference() {
  const scheme = useColorScheme();
  const [appearance, setAppearanceState] = useState<Appearance>('system');
  useEffect(() => {
    let active = true;
    void secureStorage.getItem(APPEARANCE_KEY)
      .then(raw => { if (active && raw) setAppearanceState(parseAppearance(raw)); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  const setAppearance = (next: Appearance) => {
    setAppearanceState(next);
    void secureStorage.setItem(APPEARANCE_KEY, next).catch(() => {});
  };
  return {appearance, setAppearance, theme: resolveTheme(appearance, scheme)};
}
