import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AchievementProgress {
  id: string;
  progress: number;
  completed: boolean;
  completedAt: Date | null;
}

interface AchievementDefinition {
  id: string;
  type: string;
  threshold: number;
  name: string;
}

interface UseAchievementsReturn {
  achievements: AchievementProgress[];
  checkAndUnlock: (type: string, value: number, userId: string) => Promise<string[]>;
  totalCompleted: number;
  totalAchievements: number;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Manages achievement progress for the current user.
 * Persists to and reads from the `user_achievements` and `achievements` tables in Supabase.
 */
export function useAchievements(userId: string | null): UseAchievementsReturn {
  const [achievements, setAchievements] = useState<AchievementProgress[]>([]);
  const [definitions, setDefinitions] = useState<AchievementDefinition[]>([]);

  // Load achievement definitions and current user progress on mount / userId change
  useEffect(() => {
    if (!userId) {
      setAchievements([]);
      setDefinitions([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        // Fetch all achievement definitions
        const { data: defs, error: defsError } = await supabase
          .from('achievements')
          .select('id, type, threshold, name');

        if (defsError) throw defsError;
        if (cancelled) return;

        const allDefs: AchievementDefinition[] = defs ?? [];
        setDefinitions(allDefs);

        // Fetch this user's progress rows
        const { data: userRows, error: userError } = await supabase
          .from('user_achievements')
          .select('achievement_id, progress, completed, completed_at')
          .eq('user_id', userId);

        if (userError) throw userError;
        if (cancelled) return;

        const progressMap = new Map<string, { progress: number; completed: boolean; completedAt: Date | null }>();
        for (const row of userRows ?? []) {
          progressMap.set(row.achievement_id, {
            progress: row.progress,
            completed: row.completed,
            completedAt: row.completed_at ? new Date(row.completed_at) : null,
          });
        }

        const merged: AchievementProgress[] = allDefs.map((def) => {
          const existing = progressMap.get(def.id);
          return {
            id: def.id,
            progress: existing?.progress ?? 0,
            completed: existing?.completed ?? false,
            completedAt: existing?.completedAt ?? null,
          };
        });

        setAchievements(merged);
      } catch (err) {
        console.warn('useAchievements: failed to load achievements', err);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  /**
   * Checks whether `value` satisfies any achievement thresholds of `type`
   * that the user has not yet completed. Unlocks them and returns their IDs.
   */
  const checkAndUnlock = useCallback(
    async (type: string, value: number, uid: string): Promise<string[]> => {
      const relevantDefs = definitions.filter((d) => d.type === type && d.threshold <= value);
      if (relevantDefs.length === 0) return [];

      const newlyUnlocked: string[] = [];
      const now = new Date();

      for (const def of relevantDefs) {
        const current = achievements.find((a) => a.id === def.id);
        if (current?.completed) continue;

        try {
          const { error } = await supabase
            .from('user_achievements')
            .upsert(
              {
                user_id: uid,
                achievement_id: def.id,
                progress: value,
                completed: true,
                completed_at: now.toISOString(),
              },
              { onConflict: 'user_id,achievement_id' }
            );

          if (!error) {
            newlyUnlocked.push(def.id);
          }
        } catch (err) {
          console.warn(`useAchievements: failed to unlock ${def.id}`, err);
        }
      }

      if (newlyUnlocked.length > 0) {
        setAchievements((prev) =>
          prev.map((a) => {
            if (newlyUnlocked.includes(a.id)) {
              return { ...a, progress: value, completed: true, completedAt: now };
            }
            // Update progress even for not-yet-completed achievements of this type
            const def = definitions.find((d) => d.id === a.id && d.type === type);
            if (def && !a.completed) {
              return { ...a, progress: Math.max(a.progress, value) };
            }
            return a;
          })
        );
      } else {
        // Still update progress for non-completed achievements of this type
        setAchievements((prev) =>
          prev.map((a) => {
            const def = definitions.find((d) => d.id === a.id && d.type === type);
            if (def && !a.completed) {
              return { ...a, progress: Math.max(a.progress, value) };
            }
            return a;
          })
        );
      }

      return newlyUnlocked;
    },
    [achievements, definitions]
  );

  const totalCompleted = achievements.filter((a) => a.completed).length;
  const totalAchievements = achievements.length;

  return {
    achievements,
    checkAndUnlock,
    totalCompleted,
    totalAchievements,
  };
}
