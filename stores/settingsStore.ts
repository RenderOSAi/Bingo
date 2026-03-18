import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_STORAGE_KEY = '@sport_fusion_bingo/settings';

export type MusicTrack = 'stadium_anthem' | 'game_day' | 'victory_lap';

interface SettingsState {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  selectedTrack: MusicTrack;
  volume: number;
  toggleMusic: () => void;
  toggleSfx: () => void;
  setTrack: (track: MusicTrack) => void;
  setVolume: (volume: number) => void;
  loadSettings: () => Promise<void>;
  saveSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()((set, get) => ({
  musicEnabled: true,
  sfxEnabled: true,
  selectedTrack: 'game_day',
  volume: 0.7,

  toggleMusic: () => {
    set((state) => ({ musicEnabled: !state.musicEnabled }));
    get().saveSettings();
  },

  toggleSfx: () => {
    set((state) => ({ sfxEnabled: !state.sfxEnabled }));
    get().saveSettings();
  },

  setTrack: (track: MusicTrack) => {
    set({ selectedTrack: track });
    get().saveSettings();
  },

  setVolume: (volume: number) => {
    const clamped = Math.min(1, Math.max(0, volume));
    set({ volume: clamped });
    get().saveSettings();
  },

  loadSettings: async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SettingsState>;
        set({
          musicEnabled: parsed.musicEnabled ?? true,
          sfxEnabled: parsed.sfxEnabled ?? true,
          selectedTrack: parsed.selectedTrack ?? 'game_day',
          volume: parsed.volume ?? 0.7,
        });
      }
    } catch (e) {
      // If loading fails, keep defaults
      console.warn('Failed to load settings from AsyncStorage:', e);
    }
  },

  saveSettings: async () => {
    try {
      const { musicEnabled, sfxEnabled, selectedTrack, volume } = get();
      const toStore = { musicEnabled, sfxEnabled, selectedTrack, volume };
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toStore));
    } catch (e) {
      console.warn('Failed to save settings to AsyncStorage:', e);
    }
  },
}));
