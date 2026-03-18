// Supabase Edge Function: daily-reset
// Triggered via Supabase Cron (pg_cron) once per day
// Resets chips, updates login streaks

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const STANDARD_DAILY_CHIPS = 5;
const VIP_DAILY_CHIPS = 50;
// VIP threshold: users with premium_coins > 0 are considered VIP
const VIP_PREMIUM_THRESHOLD = 0;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

interface Profile {
  id: string;
  chips: number;
  premium_coins: number;
  last_daily_bonus: string | null;
  login_streak: number;
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Allow POST (from cron) or GET (manual trigger)
  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setUTCHours(0, 0, 0, 0);

  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setUTCDate(yesterdayStart.getUTCDate() - 1);

  try {
    // Fetch all profiles
    const { data: profiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, chips, premium_coins, last_daily_bonus, login_streak');

    if (fetchError) {
      console.error('Failed to fetch profiles:', fetchError);
      return new Response(JSON.stringify({ error: fetchError.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const updates: Array<{
      id: string;
      chips: number;
      login_streak: number;
      last_daily_bonus: string;
    }> = [];

    for (const profile of (profiles as Profile[])) {
      const isVip = profile.premium_coins > VIP_PREMIUM_THRESHOLD;
      const dailyChips = isVip ? VIP_DAILY_CHIPS : STANDARD_DAILY_CHIPS;

      // Calculate new login streak
      let newStreak = 1;
      if (profile.last_daily_bonus) {
        const lastBonus = new Date(profile.last_daily_bonus);
        const lastBonusDayStart = new Date(lastBonus);
        lastBonusDayStart.setUTCHours(0, 0, 0, 0);

        const diffDays = Math.round(
          (todayStart.getTime() - lastBonusDayStart.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (diffDays === 1) {
          // Consecutive day — extend streak
          newStreak = (profile.login_streak ?? 0) + 1;
        } else if (diffDays === 0) {
          // Already claimed today (shouldn't happen with daily cron, but guard it)
          newStreak = profile.login_streak ?? 1;
        } else {
          // Missed one or more days — reset streak
          newStreak = 1;
        }
      }

      // Streak bonus chips (every 7-day streak gives bonus)
      let streakBonus = 0;
      if (newStreak % 7 === 0) {
        streakBonus = 10;
      } else if (newStreak % 3 === 0) {
        streakBonus = 3;
      }

      updates.push({
        id: profile.id,
        chips: dailyChips + streakBonus,
        login_streak: newStreak,
        last_daily_bonus: now.toISOString(),
      });
    }

    // Batch update in chunks of 100
    const CHUNK_SIZE = 100;
    let totalUpdated = 0;
    const errors: string[] = [];

    for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
      const chunk = updates.slice(i, i + CHUNK_SIZE);

      for (const update of chunk) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            chips: update.chips,
            login_streak: update.login_streak,
            last_daily_bonus: update.last_daily_bonus,
            updated_at: now.toISOString(),
          })
          .eq('id', update.id);

        if (updateError) {
          errors.push(`User ${update.id}: ${updateError.message}`);
        } else {
          totalUpdated++;
        }
      }
    }

    // Log chip transactions for auditing (batch insert)
    const transactions = updates.map((u) => ({
      user_id: u.id,
      amount: u.chips,
      reason: `Daily reset — streak ${u.login_streak}`,
    }));

    if (transactions.length > 0) {
      const { error: txError } = await supabase
        .from('chip_transactions')
        .insert(transactions);

      if (txError) {
        console.warn('Failed to log transactions:', txError.message);
      }
    }

    const result = {
      success: true,
      processedAt: now.toISOString(),
      totalProfiles: profiles.length,
      totalUpdated,
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log('Daily reset complete:', result);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Daily reset error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
