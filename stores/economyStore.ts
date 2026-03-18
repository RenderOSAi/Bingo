import { create } from 'zustand';
import { supabase } from '../services/supabase';

const DAILY_BONUS_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Bonus chips per streak day (caps at day 7+)
const STREAK_BONUS: Record<number, number> = {
  1: 100,
  2: 150,
  3: 200,
  4: 250,
  5: 300,
  6: 400,
  7: 500,
};

function getBonusForStreak(streak: number): number {
  const day = Math.min(streak, 7);
  return STREAK_BONUS[day] ?? 500;
}

interface EconomyState {
  chips: number;
  premiumCoins: number;
  lastDailyBonus: Date | null;
  loginStreak: number;
  isLoading: boolean;

  // Computed getter exposed as a regular boolean (updated on relevant state changes)
  canClaimDailyBonus: boolean;

  setBalance: (chips: number, premiumCoins: number) => void;
  spendChips: (amount: number) => Promise<boolean>;
  addChips: (amount: number) => void;
  claimDailyBonus: () => Promise<number>;
  sync: () => Promise<void>;
}

function computeCanClaim(lastDailyBonus: Date | null): boolean {
  if (!lastDailyBonus) return true;
  return Date.now() - lastDailyBonus.getTime() >= DAILY_BONUS_INTERVAL_MS;
}

export const useEconomyStore = create<EconomyState>()((set, get) => ({
  chips: 0,
  premiumCoins: 0,
  lastDailyBonus: null,
  loginStreak: 0,
  isLoading: false,
  canClaimDailyBonus: true,

  setBalance: (chips: number, premiumCoins: number) => {
    set({ chips, premiumCoins });
  },

  spendChips: async (amount: number): Promise<boolean> => {
    const { chips } = get();
    if (chips < amount) return false;

    // Optimistic update
    set({ chips: chips - amount });

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        // Rollback
        set({ chips });
        return false;
      }

      const { error } = await supabase
        .from('profiles')
        .update({ chips: chips - amount })
        .eq('id', user.id);

      if (error) {
        // Rollback on server error
        set({ chips });
        return false;
      }

      return true;
    } catch {
      // Rollback on unexpected error
      set({ chips });
      return false;
    }
  },

  addChips: (amount: number) => {
    set((state) => ({ chips: state.chips + amount }));
  },

  claimDailyBonus: async (): Promise<number> => {
    const { canClaimDailyBonus, loginStreak } = get();
    if (!canClaimDailyBonus) return 0;

    set({ isLoading: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const now = new Date();
      const newStreak = loginStreak + 1;
      const earned = getBonusForStreak(newStreak);

      const { data, error } = await supabase
        .from('profiles')
        .update({
          chips: get().chips + earned,
          last_daily_bonus: now.toISOString(),
          login_streak: newStreak,
        })
        .eq('id', user.id)
        .select('chips, last_daily_bonus, login_streak')
        .single();

      if (error) throw error;

      set({
        chips: data.chips,
        lastDailyBonus: new Date(data.last_daily_bonus),
        loginStreak: data.login_streak,
        canClaimDailyBonus: false,
      });

      return earned;
    } finally {
      set({ isLoading: false });
    }
  },

  sync: async () => {
    set({ isLoading: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('chips, premium_coins, last_daily_bonus, login_streak')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      const lastDailyBonus = data.last_daily_bonus
        ? new Date(data.last_daily_bonus)
        : null;

      set({
        chips: data.chips,
        premiumCoins: data.premium_coins,
        lastDailyBonus,
        loginStreak: data.login_streak,
        canClaimDailyBonus: computeCanClaim(lastDailyBonus),
      });
    } finally {
      set({ isLoading: false });
    }
  },
}));
