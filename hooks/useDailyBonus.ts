import { useMemo } from 'react';
import { useEconomyStore } from '../stores/economyStore';

const DAILY_BONUS_INTERVAL_MS = 24 * 60 * 60 * 1000;

// Bonus chips per streak day (mirrors economyStore logic, caps at day 7)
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

interface UseDailyBonusReturn {
  /** Whether the daily bonus is available to claim right now. */
  isDue: boolean;
  /** Current login streak (days). */
  streakDays: number;
  /** Chips the user will earn on their next claim. */
  bonusAmount: number;
  /** Claim the bonus; resolves once the server round-trip completes. */
  claim: () => Promise<void>;
  /** Date of the last successful claim, or null if never claimed. */
  lastClaimed: Date | null;
}

/**
 * Custom hook that exposes daily login bonus state and a claim action.
 * Reads from and writes to the economyStore.
 */
export function useDailyBonus(): UseDailyBonusReturn {
  const lastDailyBonus = useEconomyStore((s) => s.lastDailyBonus);
  const loginStreak = useEconomyStore((s) => s.loginStreak);
  const claimDailyBonus = useEconomyStore((s) => s.claimDailyBonus);

  const isDue = useMemo<boolean>(() => {
    if (!lastDailyBonus) return true;
    return Date.now() - lastDailyBonus.getTime() >= DAILY_BONUS_INTERVAL_MS;
  }, [lastDailyBonus]);

  // The bonus the user will earn is for streak + 1 (the next claim)
  const bonusAmount = useMemo<number>(
    () => getBonusForStreak(loginStreak + 1),
    [loginStreak]
  );

  const claim = async (): Promise<void> => {
    await claimDailyBonus();
  };

  return {
    isDue,
    streakDays: loginStreak,
    bonusAmount,
    claim,
    lastClaimed: lastDailyBonus,
  };
}
