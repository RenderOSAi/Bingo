import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES, Achievement } from '../../constants/achievements';
import { useAuthStore } from '../../stores/authStore';

type CategoryId = 'all' | 'wins' | 'daily' | 'sport' | 'special';

// Simulate some completed achievements based on total_games
function getCompletedIds(totalGames: number): Set<string> {
  const completed = new Set<string>();
  if (totalGames >= 1) completed.add('getting_started');
  // first_bingo requires a win, assume 40% win rate
  if (totalGames >= 3) completed.add('first_bingo');
  return completed;
}

function getProgress(achievement: Achievement, totalGames: number): number {
  if (achievement.requirementType === 'games_played') {
    return Math.min(totalGames, achievement.requirementValue);
  }
  if (achievement.requirementType === 'total_wins') {
    const wins = Math.floor(totalGames * 0.4);
    return Math.min(wins, achievement.requirementValue);
  }
  return 0;
}

export default function AchievementsScreen() {
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const { profile } = useAuthStore();

  const totalGames = profile?.total_games ?? 0;
  const completedIds = getCompletedIds(totalGames);

  const visibleAchievements = ACHIEVEMENTS.filter(a => {
    if (a.hidden && !completedIds.has(a.id)) return false;
    if (activeCategory === 'all') return true;
    return a.category === activeCategory;
  });

  const completedCount = ACHIEVEMENTS.filter(a => completedIds.has(a.id)).length;
  const totalCount = ACHIEVEMENTS.filter(a => !a.hidden).length;

  return (
    <LinearGradient colors={['#0f0f1a', '#1a1a2e']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Achievements</Text>
              <Text style={styles.headerSub}>
                <Text style={styles.completedCount}>{completedCount}</Text>
                <Text style={styles.totalCount}> / {totalCount} completed</Text>
              </Text>
            </View>
            <View style={styles.trophyCircle}>
              <Text style={styles.trophyEmoji}>🏆</Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.overallProgressBar}>
            <LinearGradient
              colors={['#FFD700', '#FF9500']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.overallProgressFill,
                { width: `${Math.round((completedCount / totalCount) * 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.progressLabel}>
            {Math.round((completedCount / totalCount) * 100)}% Complete
          </Text>

          {/* Category Filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {ACHIEVEMENT_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setActiveCategory(cat.id as CategoryId)}
                activeOpacity={0.8}
              >
                {activeCategory === cat.id ? (
                  <LinearGradient
                    colors={['#FFD700', '#B8860B']}
                    style={styles.filterPillActive}
                  >
                    <Text style={styles.filterPillIcon}>{cat.icon}</Text>
                    <Text style={styles.filterPillTextActive}>{cat.label}</Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.filterPill}>
                    <Text style={styles.filterPillIcon}>{cat.icon}</Text>
                    <Text style={styles.filterPillText}>{cat.label}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Achievements List */}
          {visibleAchievements.map((achievement) => {
            const isCompleted = completedIds.has(achievement.id);
            const progress = getProgress(achievement, totalGames);
            const progressPercent = Math.min(
              (progress / achievement.requirementValue) * 100,
              100
            );

            return (
              <View
                key={achievement.id}
                style={[
                  styles.achievementCard,
                  isCompleted && styles.achievementCardCompleted,
                ]}
              >
                {/* Gold glow for completed */}
                {isCompleted && (
                  <View style={styles.completedGlow} />
                )}

                <View style={[styles.achievementIcon, isCompleted && styles.achievementIconCompleted]}>
                  <Text style={styles.achievementEmoji}>{achievement.icon}</Text>
                  {isCompleted && (
                    <View style={styles.checkmark}>
                      <Ionicons name="checkmark" size={10} color="#fff" />
                    </View>
                  )}
                </View>

                <View style={styles.achievementContent}>
                  <View style={styles.achievementNameRow}>
                    <Text style={[styles.achievementName, !isCompleted && styles.achievementNameDimmed]}>
                      {achievement.name}
                    </Text>
                    {achievement.hidden && (
                      <View style={styles.hiddenBadge}>
                        <Text style={styles.hiddenBadgeText}>SECRET</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.achievementDesc}>{achievement.description}</Text>

                  {/* Progress bar (for non-boolean achievements) */}
                  {achievement.requirementValue > 1 && !isCompleted && (
                    <View style={styles.progressRow}>
                      <View style={styles.progressBarSmall}>
                        <View
                          style={[
                            styles.progressFillSmall,
                            { width: `${progressPercent}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles.progressText}>
                        {progress}/{achievement.requirementValue}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.rewardBadge}>
                  <Text style={[styles.rewardValue, isCompleted && styles.rewardValueCompleted]}>
                    +{achievement.rewardChips}
                  </Text>
                  <Text style={styles.rewardLabel}>chips</Text>
                </View>
              </View>
            );
          })}

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: 0.5,
  },
  headerSub: { marginTop: 4 },
  completedCount: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.gold,
  },
  totalCount: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  trophyCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  trophyEmoji: { fontSize: 26 },

  overallProgressBar: {
    height: 8,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 4,
    marginBottom: 6,
    overflow: 'hidden',
  },
  overallProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 16,
    textAlign: 'right',
  },

  filterRow: {
    paddingBottom: 16,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 6,
  },
  filterPillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  filterPillIcon: { fontSize: 14 },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterPillTextActive: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textInverse,
  },

  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  achievementCardCompleted: {
    borderColor: Colors.goldDark,
    backgroundColor: '#1D1B00',
  },
  completedGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,215,0,0.04)',
  },
  achievementIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  achievementIconCompleted: {
    backgroundColor: 'rgba(255,215,0,0.15)',
    borderWidth: 1.5,
    borderColor: Colors.goldDark,
  },
  achievementEmoji: { fontSize: 24 },
  checkmark: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#1D1B00',
  },

  achievementContent: { flex: 1 },
  achievementNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  achievementName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  achievementNameDimmed: {
    color: Colors.textSecondary,
  },
  hiddenBadge: {
    backgroundColor: Colors.premiumBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.premium,
  },
  hiddenBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.premium,
    letterSpacing: 0.5,
  },
  achievementDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 6,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBarSmall: {
    flex: 1,
    height: 5,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  progressFillSmall: {
    height: '100%',
    backgroundColor: Colors.info,
    borderRadius: 2.5,
  },
  progressText: {
    fontSize: 11,
    color: Colors.textMuted,
    minWidth: 36,
    textAlign: 'right',
  },

  rewardBadge: { alignItems: 'center' },
  rewardValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  rewardValueCompleted: {
    color: Colors.gold,
  },
  rewardLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },

  bottomSpacer: { height: 24 },
});
