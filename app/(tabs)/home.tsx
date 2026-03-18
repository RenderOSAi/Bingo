import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SportThemes } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { useEconomyStore } from '../../stores/economyStore';
import { ACHIEVEMENTS } from '../../constants/achievements';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const FEATURED_SPORT = 'basketball';
const SPORT_OF_DAY_THEME = SportThemes[FEATURED_SPORT];

// Fake recent achievements for display
const RECENT_ACHIEVEMENTS = ACHIEVEMENTS.filter(a => !a.hidden).slice(0, 3);

export default function HomeScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const { chips, canClaimDailyBonus, loginStreak, claimDailyBonus, isLoading } = useEconomyStore();

  const [claiming, setClaiming] = useState(false);
  const [claimedAmount, setClaimedAmount] = useState<number | null>(null);

  const handleClaimBonus = async () => {
    setClaiming(true);
    try {
      const earned = await claimDailyBonus();
      setClaimedAmount(earned);
    } catch (e) {
      // handled silently
    } finally {
      setClaiming(false);
    }
  };

  const username = profile?.username ?? 'Champion';
  const totalGames = profile?.total_games ?? 0;
  const wins = Math.floor(totalGames * 0.4); // placeholder
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  return (
    <LinearGradient colors={['#0f0f1a', '#1a1a2e']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.username}>{username} 👋</Text>
            </View>
            <TouchableOpacity style={styles.chipBadge} onPress={() => router.push('/(tabs)/shop')}>
              <LinearGradient colors={['#3D2E00', '#2A2100']} style={styles.chipBadgeGradient}>
                <Text style={styles.chipIcon}>🪙</Text>
                <Text style={styles.chipCount}>{chips.toLocaleString()}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Daily Bonus Card */}
          {canClaimDailyBonus && (
            <View style={styles.bonusCard}>
              <LinearGradient
                colors={['#2A1A00', '#3D2E00', '#1A1300']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bonusGradient}
              >
                <View style={styles.bonusHeader}>
                  <Text style={styles.bonusTitle}>🎁 Daily Login Bonus</Text>
                  <View style={styles.streakBadge}>
                    <Text style={styles.streakText}>🔥 Day {loginStreak + 1}</Text>
                  </View>
                </View>
                <Text style={styles.bonusSubtitle}>
                  Claim your streak reward — up to 500 chips!
                </Text>
                <TouchableOpacity
                  style={styles.claimButton}
                  onPress={handleClaimBonus}
                  disabled={claiming}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#FFD700', '#FF9500']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.claimGradient}
                  >
                    {claiming ? (
                      <ActivityIndicator color={Colors.textInverse} />
                    ) : (
                      <Text style={styles.claimButtonText}>
                        {claimedAmount !== null ? `+${claimedAmount} Chips!` : 'CLAIM!'}
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          )}

          {/* Sport of the Day */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Sport of the Day</Text>
            <Text style={styles.sectionSub}>Featured theme</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => router.push(`/(game)/lobby?sport=${FEATURED_SPORT}` as any)}
          >
            <LinearGradient
              colors={SPORT_OF_DAY_THEME.gradient as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.featuredBanner}
            >
              <Text style={styles.featuredIcon}>{SPORT_OF_DAY_THEME.icon}</Text>
              <View style={styles.featuredContent}>
                <Text style={styles.featuredName}>Basketball</Text>
                <Text style={styles.featuredDescription}>Nothing but net — play now!</Text>
                <View style={styles.featuredBadge}>
                  <Text style={styles.featuredBadgeText}>TODAY'S PICK</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={28} color="rgba(255,255,255,0.6)" />
            </LinearGradient>
          </TouchableOpacity>

          {/* Quick Play */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/play')}
          >
            <LinearGradient
              colors={['#FFD700', '#FF9500', '#FF6B00']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.playNowButton}
            >
              <Text style={styles.playNowIcon}>🎮</Text>
              <Text style={styles.playNowText}>PLAY NOW</Text>
              <View style={styles.playNowCost}>
                <Text style={styles.playNowCostText}>2 🪙</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{totalGames}</Text>
              <Text style={styles.statLabel}>Games Played</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{wins}</Text>
              <Text style={styles.statLabel}>Wins</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: Colors.success }]}>{winRate}%</Text>
              <Text style={styles.statLabel}>Win Rate</Text>
            </View>
          </View>

          {/* Recent Achievements */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Achievements</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/achievements')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {RECENT_ACHIEVEMENTS.map((achievement) => (
            <View key={achievement.id} style={styles.achievementRow}>
              <View style={styles.achievementIcon}>
                <Text style={styles.achievementEmoji}>{achievement.icon}</Text>
              </View>
              <View style={styles.achievementInfo}>
                <Text style={styles.achievementName}>{achievement.name}</Text>
                <Text style={styles.achievementDesc}>{achievement.description}</Text>
              </View>
              <View style={styles.achievementReward}>
                <Text style={styles.achievementRewardText}>+{achievement.rewardChips}</Text>
                <Text style={styles.achievementRewardLabel}>chips</Text>
              </View>
            </View>
          ))}

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  username: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 0.5,
  },
  chipBadge: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  chipBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  chipIcon: { fontSize: 16 },
  chipCount: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.gold,
  },

  bonusCard: {
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  bonusGradient: { padding: 16 },
  bonusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  bonusTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.gold,
  },
  streakBadge: {
    backgroundColor: 'rgba(255,100,0,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,150,0,0.4)',
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.warning,
  },
  bonusSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 14,
  },
  claimButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  claimGradient: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  claimButtonText: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 2,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  sectionSub: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  seeAll: {
    fontSize: 13,
    color: Colors.gold,
    fontWeight: '600',
  },

  featuredBanner: {
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  featuredIcon: { fontSize: 48, marginRight: 16 },
  featuredContent: { flex: 1 },
  featuredName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  featuredDescription: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 8,
  },
  featuredBadge: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  featuredBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 1,
  },

  playNowButton: {
    borderRadius: 16,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 10,
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 12,
  },
  playNowIcon: { fontSize: 24 },
  playNowText: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 3,
  },
  playNowCost: {
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  playNowCostText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.cardBorder,
    marginHorizontal: 8,
  },

  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
  },
  achievementIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achievementEmoji: { fontSize: 22 },
  achievementInfo: { flex: 1 },
  achievementName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  achievementDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  achievementReward: { alignItems: 'center' },
  achievementRewardText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.gold,
  },
  achievementRewardLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },

  bottomSpacer: { height: 16 },
});
