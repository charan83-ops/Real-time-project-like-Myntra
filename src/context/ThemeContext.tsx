import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEMES, ThemeSchema, ThemeType } from '../theme/themes';
import { getThemePreference, updateThemePreference } from '../utils/api';

type ThemeMode = ThemeType | 'system';

interface ThemeContextProps {
  theme: ThemeSchema;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

const ASYNC_THEME_KEY = '@myntra_theme_mode';

export const ThemeProvider: React.FC<{ children: React.ReactNode; userId?: string }> = ({ children, userId }) => {
  const systemColorScheme = useColorScheme(); // 'light' or 'dark'
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load cached theme from AsyncStorage and sync with backend on mount
  useEffect(() => {
    const initializeTheme = async () => {
      try {
        setIsLoading(true);
        
        // 1. Check local storage cache
        const localTheme = await AsyncStorage.getItem(ASYNC_THEME_KEY);
        if (localTheme) {
          setThemeModeState(localTheme as ThemeMode);
        }

        // 2. Fetch theme preference from database backend (cloud sync)
        // If a setting exists in the backend, it overrides the local setting (cloud source of truth)
        const backendPref = await getThemePreference(userId);
        if (backendPref && backendPref.themeMode) {
          const syncedMode = backendPref.themeMode as ThemeMode;
          setThemeModeState(syncedMode);
          await AsyncStorage.setItem(ASYNC_THEME_KEY, syncedMode);
        }
      } catch (error) {
        console.warn('Could not initialize or sync theme preferences:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeTheme();
  }, [userId]);

  // Set and persist new theme mode
  const setThemeMode = async (newMode: ThemeMode) => {
    try {
      setThemeModeState(newMode);
      
      // Save locally to AsyncStorage (immediate offline responsiveness)
      await AsyncStorage.setItem(ASYNC_THEME_KEY, newMode);

      // Sync backend asynchronously
      // Map 'system' setting or specific theme choices to database
      await updateThemePreference(newMode === 'system' ? 'system' : (newMode as any), userId);
    } catch (error) {
      console.error('Failed to save or sync theme mode changes:', error);
    }
  };

  // Determine active theme colors based on selected mode
  const getActiveTheme = (): ThemeSchema => {
    if (themeMode === 'system') {
      const activeSystem = systemColorScheme === 'dark' ? 'dark' : 'light';
      return THEMES[activeSystem];
    }
    
    return THEMES[themeMode] || THEMES.light;
  };

  return (
    <ThemeContext.Provider value={{ theme: getActiveTheme(), themeMode, setThemeMode, isLoading }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Custom Hook to consume theme values easily in any functional component
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
