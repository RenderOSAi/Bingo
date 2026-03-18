// Economy constants for Sport Fusion Bingo

export const Economy = {
  // Daily free chips
  DAILY_FREE_CHIPS: 5,
  DAILY_BONUS_MIN: 1,
  DAILY_BONUS_MAX: 5,  // streak bonus caps

  // Game costs
  STANDARD_GAME_COST: 2,
  TOURNAMENT_GAME_COST: 5,
  SURPRISE_TOURNAMENT_COST: 8,  // extra for surprise mode
  PRACTICE_COST: 0,             // free practice mode

  // Win rewards (chips)
  STANDARD_WIN_REWARD: 3,
  TOURNAMENT_WIN_REWARD: 10,
  SURPRISE_WIN_REWARD: 20,
  RUNNER_UP_REWARD: 2,

  // Achievement rewards
  ACHIEVEMENT_MIN: 2,
  ACHIEVEMENT_MAX: 25,

  // IAP Product IDs (match your App Store / Play Store product IDs)
  IAP_PRODUCTS: [
    {
      id: 'chips_starter_pack',
      name: 'Starter Pack',
      chips: 20,
      price: '$0.99',
      badge: null,
      popular: false,
    },
    {
      id: 'chips_value_pack',
      name: 'Value Pack',
      chips: 120,
      price: '$4.99',
      badge: 'BEST VALUE',
      popular: true,
    },
    {
      id: 'chips_super_pack',
      name: 'Super Pack',
      chips: 300,
      price: '$9.99',
      badge: null,
      popular: false,
    },
    {
      id: 'chips_mega_pack',
      name: 'Mega Pack',
      chips: 700,
      price: '$19.99',
      badge: 'MOST CHIPS',
      popular: false,
    },
    {
      id: 'vip_monthly',
      name: 'VIP Monthly',
      chips: 0,           // 50 chips/day instead
      dailyChips: 50,
      price: '$9.99/mo',
      badge: 'VIP',
      popular: false,
      isSubscription: true,
    },
  ],
} as const;

export const LOGIN_STREAK_BONUSES: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 2,
  5: 3,
  6: 3,
  7: 5,    // 7-day streak = big bonus
  14: 8,
  30: 15,
};

export function getStreakBonus(streak: number): number {
  const milestones = Object.keys(LOGIN_STREAK_BONUSES)
    .map(Number)
    .sort((a, b) => b - a);
  const milestone = milestones.find(m => streak >= m);
  if (milestone) return LOGIN_STREAK_BONUSES[milestone];
  return Economy.DAILY_BONUS_MIN;
}
