import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import { SPORTS } from '../../constants/sports';
import { useGameStore } from '../../stores/gameStore';
import { useEconomyStore } from '../../stores/economyStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const WIN_CHIPS = 3;
const LOSS_CHIPS = 0;

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sport: string; won: string; calls: string }>();

  const sportId = (params.sport ?? 'soccer') as SportId;
  const isWin = params.won === 'true';
  const totalCalls = parseInt(params.calls ?? '0', 10);

  const sport = SPORTS[sportId] ?? SPORTS.soccer;
  const theme = SportThemes[sportId] ?? SportThemes.soccer;

  const { reset } = useGameStore();
  const { addChips } = useEconomyStore();

  // Animations
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const chipBounceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Award chips on win
    if (isWin) {
      addChips(WIN_CHIPS);
    }

    // Entrance animation
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Chip bounce loop for win
    if (isWin) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(chipBounceAnim, { toValue: -8, duration: 400, useNativeDriver: true }),
          Animated.timing(chipBounceAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, []);

  const handlePlayAgain = () => {
    reset();
    router.replace(`/(game)/lobby?sport=${sportId}` as any);
  };

  const handleGoHome = () => {
    reset();
    router.replace('/(tabs)/home');
  };

  const chipsEarned = isWin ? WIN_CHIPS : LOSS_CHIPS;
  const chipsSpent = 2;
  const netChips = chipsEarned - chipsSpent;

  // Fake achievement unlocked on first win
  const achievementUnlocked = isWin && totalCalls < 30;

  return (
    <LinearGradient
      colors={isWin ? ['#0D3B0F', '#1B5E20', '#0f0f1a'] : ['#1A0A03', '#0f0f1a', '#0f0f1a']}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Result Header */}
          <Animated.View style={[styles.resultHeader, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
            {isWin ? (
              <>
                <Text style={styles.resultEmoji}>🎉</Text>
                <Text style={styles.resultTitle}>{sport.bingoName}</Text>
                <Text style={styles.resultSubtitle}>You're a champion!</Text>
              </>
            ) : (
              <>
                <Text style={styles.resultEmoji}>😤</Text>
                <Text style={[styles.resultTitle, styles.resultTitleLoss]}>Better Luck Next Time!</Text>
                <Text style={styles.resultSubtitle}>You fought hard — keep going!</Text>
              </>
            )}

            {/* Sport icon */}
            <View style={styles.sportIconCircle}>
              <Text style={styles.sportIconLarge}>{sport.icon}</Text>
            </View>
          </Animated.View>

          {/* Stats Card */}
          <Animated.View style={[styles.statsCard, { opacity: fadeAnim }]}>
            <LinearGradient colors={['#1A1A2E', '#16213E']} style={styles.statsGradient}>
              <Text style={styles.statsTitle}>Game Stats</Text>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Ionicons name="list-outline" size={20} color={Colors.info} />
                  <Text style={styles.statValue}>{totalCalls}</Text>
                  <Text style={styles.statLabel}>Total Calls</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Ionicons
                    name={isWin ? 'trophy-outline' : 'medal-outline'}
                    size={20}
                    color={isWin ? Colors.gold : Colors.textMuted}
                  />
                  <Text style={[styles.statValue, isWin && { color: Colors.gold }]}>
                    {isWin ? '1st' : 'N/A'}
                  </Text>
                  <Text style={styles.statLabel}>Position</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Animated.View style={{ transform: [{ translateY: chipBounceAnim }] }}>
                    <Text style={styles.chipEmoji}>🪙</Text>
                  </Animated.View>
                  <Text style={[
                    styles.statValue,
                    netChips > 0 ? styles.netPositive : styles.netNegative,
                  ]}>
                    {netChips > 0 ? `+${netChips}` : netChips}
                  </Text>
                  <Text style={styles.statLabel}>Net Chips</Text>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Chips Breakdown */}
          <Animated.View style={[styles.chipsCard, { opacity: fadeAnim }]}>
            <View style={styles.chipsRow}>
              <Text style={styles.chipsRowLabel}>Chips spent</Text>
              <Text style={styles.chipsRowNegative}>-{chipsSpent} 🪙</Text>
            </View>
            <View style={styles.chipsRow}>
              <Text style={styles.chipsRowLabel}>Chips earned</Text>
              <Text style={[styles.chipsRowPositive, !isWin && { color: Colors.textMuted }]}>
                +{chipsEarned} 🪙
              </Text>
            </View>
            <View style={styles.chipsDivider} />
            <View style={styles.chipsRow}>
              <Text style={styles.chipsRowTotal}>Total</Text>
              <Text style={[
                styles.chipsRowTotalValue,
                netChips >= 0 ? styles.netPositive : styles.netNegative,
              ]}>
                {netChips >= 0 ? `+${netChips}` : netChips} 🪙
              </Text>
            </View>
          </Animated.View>

          {/* Achievement Unlocked */}
          {achievementUnlocked && (
            <Animated.View style={[styles.achievementCard, { opacity: fadeAnim }]}>
              <LinearGradient
                colors={['#2A1A00', '#3D2E00']}
                style={styles.achievementGradient}
              >
                <Text style={styles.achievementNewLabel}>ACHIEVEMENT UNLOCKED</Text>
                <View style={styles.achievementRow}>
                  <Text style={styles.achievementEmoji}>🎉</Text>
                  <View>
                    <Text style={styles.achievementName}>First Bingo!</Text>
                    <Text style={styles.achievementDesc}>Win your very first game</Text>
                  </View>
                  <Text style={styles.achievementReward}>+5 🪙</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          )}

          {/* Action Buttons */}
          <Animated.View style={[styles.actionsSection, { opacity: fadeAnim }]}>
            <TouchableOpacity onPress={handlePlayAgain} activeOpacity={0.85}>
              <LinearGradient
                colors={['#FFD700', '#FF9500']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.playAgainButton}
              >
                <Ionicons name="refresh-outline" size={22} color={Colors.textInverse} />
                <Text style={styles.playAgainText}>PLAY AGAIN</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleGoHome} activeOpacity={0.85} style={styles.goHomeButton}>
              <Ionicons name="home-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.goHomeText}>Go Home</Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 24,
    alignItems: 'center',
  },

  resultHeader: {
    alignItems: 'center',
    marginBottom: 28,
    width: '100%',
  },
  resultEmoji: {
    fontSize: 72,
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
  resultTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: Colors.success,
    letterSpacing: 2,
    textAlign: 'center',
    textShadowColor: Colors.successDark,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  resultTitleLoss: {
    fontSize: 26,
    color: Colors.textPrimary,
    textShadowColor: 'transparent',
  },
  resultSubtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 8,
    marginBottom: 16,
  },
  sportIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  sportIconLarge: { fontSize: 40 },

  statsCard: {
    width: '100%',
    borderRadius: 16,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  statsGradient: { padding: 20 },
  statsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  chipEmoji: { fontSize: 20 },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: Colors.cardBorder,
    marginHorizontal: 8,
  },
  netPositive: { color: Colors.success },
  netNegative: { color: Colors.error },

  chipsCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  chipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  chipsRowLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  chipsRowNegative: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.error,
  },
  chipsRowPositive: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.success,
  },
  chipsDivider: {
    height: 1,
    backgroundColor: Colors.cardBorder,
    marginVertical: 6,
  },
  chipsRowTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  chipsRowTotalValue: {
    fontSize: 18,
    fontWeight: '900',
  },

  achievementCard: {
    width: '100%',
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  achievementGradient: { padding: 14 },
  achievementNewLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.gold,
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  achievementEmoji: { fontSize: 28 },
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
  achievementReward: {
    marginLeft: 'auto',
    fontSize: 15,
    fontWeight: '800',
    color: Colors.gold,
  },

  actionsSection: {
    width: '100%',
    gap: 12,
  },
  playAgainButton: {
    height: 60,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 10,
  },
  playAgainText: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 2,
  },
  goHomeButton: {
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.surface,
  },
  goHomeText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textSecondary,
  },

  bottomSpacer: { height: 32 },
});
