import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import { SPORTS, SPORT_ROLLOUT_ORDER, getAvailableSports } from '../../constants/sports';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 16 * 2 - 10) / 2;

// Fake online player counts
const ONLINE_COUNTS: Record<SportId, number> = {
  soccer: 1247,
  football: 986,
  basketball: 2103,
  hockey: 754,
  baseball: 631,
  cricket: 1894,
  rugby: 412,
  tennis: 889,
  golf: 323,
  mma: 1456,
};

function formatAvailableDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function PlayScreen() {
  const router = useRouter();
  const availableSports = getAvailableSports(new Date());
  const availableSportIds = new Set(availableSports.map(s => s.id));

  return (
    <LinearGradient colors={['#0f0f1a', '#1a1a2e']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Choose Your Sport</Text>
            <Text style={styles.headerSub}>Tap to enter the arena</Text>
          </View>

          {/* Cost Reminder */}
          <View style={styles.costBanner}>
            <LinearGradient
              colors={['#2A1A00', '#1A1300']}
              style={styles.costBannerGradient}
            >
              <Ionicons name="information-circle-outline" size={16} color={Colors.warning} />
              <Text style={styles.costBannerText}>
                <Text style={styles.costBannerBold}>2 chips per game</Text> — win back 3+ chips!
              </Text>
            </LinearGradient>
          </View>

          {/* Sport Grid */}
          <View style={styles.grid}>
            {SPORT_ROLLOUT_ORDER.map((sportId) => {
              const sport = SPORTS[sportId];
              const theme = SportThemes[sportId];
              const isLocked = !availableSportIds.has(sportId);
              const onlinePlayers = ONLINE_COUNTS[sportId];

              return (
                <TouchableOpacity
                  key={sportId}
                  activeOpacity={isLocked ? 1 : 0.85}
                  onPress={() => {
                    if (!isLocked) {
                      router.push(`/(game)/lobby?sport=${sportId}` as any);
                    }
                  }}
                >
                  <LinearGradient
                    colors={isLocked ? ['#1A1A2E', '#16213E'] : (theme.gradient as [string, string])}
                    style={[styles.sportCard, isLocked && styles.sportCardLocked]}
                  >
                    {/* Lock overlay */}
                    {isLocked && (
                      <View style={styles.lockOverlay}>
                        <Ionicons name="lock-closed" size={28} color="rgba(255,255,255,0.4)" />
                        <Text style={styles.comingSoonText}>
                          Coming {formatAvailableDate(sport.availableFrom)}
                        </Text>
                      </View>
                    )}

                    {/* Sport Icon */}
                    <Text style={[styles.sportIcon, isLocked && styles.sportIconLocked]}>
                      {sport.icon}
                    </Text>

                    {/* Sport Name */}
                    <Text style={[styles.sportName, isLocked && styles.sportNameLocked]}>
                      {sport.shortName}
                    </Text>

                    {/* Bingo Name */}
                    <Text style={[styles.bingoName, isLocked && styles.bingoNameLocked]}>
                      "{sport.bingoName}"
                    </Text>

                    {/* Online Count */}
                    {!isLocked && (
                      <View style={styles.onlineRow}>
                        <View style={styles.onlineDot} />
                        <Text style={styles.onlineCount}>
                          {onlinePlayers.toLocaleString()} online
                        </Text>
                      </View>
                    )}

                    {/* Play Badge */}
                    {!isLocked && (
                      <View style={styles.playBadge}>
                        <Text style={styles.playBadgeText}>PLAY</Text>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>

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

  header: { marginBottom: 16 },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  costBanner: {
    borderRadius: 12,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,183,77,0.3)',
  },
  costBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  costBannerText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  costBannerBold: {
    color: Colors.gold,
    fontWeight: '700',
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sportCard: {
    width: CARD_WIDTH,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    minHeight: 160,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sportCardLocked: {
    opacity: 0.55,
  },
  lockOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    gap: 6,
  },
  comingSoonText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '600',
    textAlign: 'center',
  },
  sportIcon: {
    fontSize: 44,
    marginBottom: 8,
  },
  sportIconLocked: {
    opacity: 0.4,
  },
  sportName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 3,
  },
  sportNameLocked: {
    opacity: 0.5,
  },
  bingoName: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 8,
  },
  bingoNameLocked: {
    opacity: 0.4,
  },
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.success,
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  onlineCount: {
    fontSize: 11,
    color: Colors.success,
    fontWeight: '600',
  },
  playBadge: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 10,
  },
  playBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 1.5,
  },

  bottomSpacer: { height: 24 },
});
