import { create } from 'zustand';
import { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';

export interface Profile {
  id: string;
  username: string;
  email: string;
  chips: number;
  premium_coins: number;
  last_daily_bonus: string | null;
  login_streak: number;
  total_games: number;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string) => Promise<void>;
  signOut: () => Promise<void>;
  setProfile: (profile: Profile | null) => void;
  updateChips: (amount: number) => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  profile: null,
  isLoading: false,

  signIn: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;

      set({ user: data.user });

      if (data.user) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();
        if (!profileError && profileData) {
          set({ profile: profileData as Profile });
        }
      }
    } finally {
      set({ isLoading: false });
    }
  },

  signUp: async (email: string, password: string, username: string) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) throw error;

      set({ user: data.user });

      if (data.user) {
        // Profile is auto-created by DB trigger handle_new_user with chips=5.
        // Update username separately since signUp metadata isn't always available immediately.
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .update({ username })
          .eq('id', data.user.id)
          .select()
          .single();

        if (!profileError && profileData) {
          set({ profile: profileData as Profile });
        }
      }
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      set({ user: null, profile: null });
    } finally {
      set({ isLoading: false });
    }
  },

  setProfile: (profile: Profile | null) => {
    set({ profile });
  },

  updateChips: (amount: number) => {
    const { profile } = get();
    if (!profile) return;
    set({
      profile: {
        ...profile,
        chips: profile.chips + amount,
      },
    });
  },
}));
