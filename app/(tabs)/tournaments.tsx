import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SportThemes } from '../../constants/colors';
import { useEconomyStore } from '../../stores/economyStore';

type FilterTab = 'All' | 'My Sport' | 'Surprise';

interface Tournament {
  id: string;
  sportId: string;
  sportIcon: string;
  sportName: string;
  entryChips: number;
  prizePool: number;
  playersJoined: number;
  maxPlayers: number;
  startsInSeconds: number;
  isSurprise: boolean;
}

const MOCK_TOURNAMENTS: Tournament[] = [
  {
    id: 't1',
    sportId: 'basketball',
    sportIcon: '🏀',
    sportName: 'Basketball',
    entryChips: 10,
    prizePool: 500,
    playersJoined: 24,
    maxPlayers: 32,
    startsInSeconds: 180,
    isSurprise: false,
  },
  {
    id: 't2',
    sportId: 'surprise',
    sportIcon: '🎁',
    sportName: 'Surprise Sport!',
    entryChips: 8,
    prizePool: 350,
    playersJoined: 15,
    maxPlayers: 20,
    startsInSeconds: 600,
    isSurprise: true,
  },
  {
    id: 't3',
    sportId: 'soccer',
    sportIcon: '⚽',
    sportName: 'Soccer',
    entryChips: 5,
    prizePool: 200,
    playersJoined: 18,
    maxPlayers: 32,
    startsInSeconds: 3600,
    isSurprise: false,
  },
  {
    id: 't4',
    sportId: 'football',
    sportIcon: '🏈',
    sportName: 'American Football',
    entryChips: 10,
    prizePool: 450,
    playersJoined: 28,
    maxPlayers: 32,
    startsInSeconds: 7200,
    isSurprise: false,
  },
  {
    id: 't5',
    sportId: 'surprise',
    sportIcon: '🎁',
    sportName: 'Mega Surprise!',
    entryChips: 15,
    prizePool: 1000,
    playersJoined: 8,
    maxPlayers: 16,
    startsInSeconds: 900,
    isSurprise: true,
  },
];

function formatCountdown(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

export default function TournamentsScreen() {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const { chips } = useEconomyStore();

  const FILTER_TABS: FilterTab[] = ['All', 'My Sport', 'Surprise'];

  const filteredTournaments = MOCK_TOURNAMENTS.filter((t) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Surprise') return t.isSurprise;
    if (activeFilter === 'My Sport') return t.sportId === 'basketball'; // placeholder
    return true;
  });

  const handleJoin = (tournament: Tournament) => {
    if (chips < tournament.entryChips) {
      Alert.alert('Not Enough Chips', `You need ${tournament.entryChips} chips to enter this tournament.`);
      return;
    }
    Alert.alert('Joining Tournament', `Entering ${tournament.sportName} tournament for ${tournament.entryChips} chips!`);
  };

  return (
    <LinearGradient colors={['#0f0f1a', '#1a1a2e']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>World Tournaments</Text>
              <Text style={styles.headerSub}>Compete for big chip prizes</Text>
            </View>
            <View style={styles.trophyContainer}>
              <Text style={styles.trophyEmoji}>🏆</Text>
            </View>
          </View>

          {/* Filter Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTER_TABS.map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveFilter(tab)}
                activeOpacity={0.8}
              >
                {activeFilter === tab ? (
                  <LinearGradient
                    colors={['#FFD700', '#B8860B']}
                    style={styles.filterTabActive}
                  >
                    <Text style={styles.filterTabTextActive}>
                      {tab === 'Surprise' ? `Surprise 🎁` : tab}
                    </Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.filterTab}>
                    <Text style={styles.filterTabText}>
                      {tab === 'Surprise' ? `Surprise 🎁` : tab}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Tournament Cards */}
          {filteredTournaments.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏟️</Text>
              <Text style={styles.emptyTitle}>No Tournaments</Text>
              <Text style={styles.emptySub}>Check back soon for new competitions!</Text>
            </View>
          ) : (
            filteredTournaments.map((tournament) => {
              const fillPercent = (tournament.playersJoined / tournament.maxPlayers) * 100;
              const isAlmostFull = fillPercent >= 80;
              const themeColor = tournament.isSurprise
                ? Colors.premium
                : (SportThemes[tournament.sportId as keyof typeof SportThemes]?.primary ?? Colors.gold);

              return (
                <View key={tournament.id} style={styles.tournamentCard}>
                  <LinearGradient
                    colors={['#1A1A2E', '#16213E']}
                    style={styles.tournamentGradient}
                  >
                    {/* Surprise badge */}
                    {tournament.isSurprise && (
                      <View style={styles.surpriseBadge}>
                        <LinearGradient colors={['#FFD700', '#FF9500']} style={styles.surpriseBadgeGradient}>
                          <Text style={styles.surpriseBadgeText}>SURPRISE</Text>
                        </LinearGradient>
                      </View>
                    )}

                    {/* Top Row */}
                    <View style={styles.tournamentTop}>
                      <View style={styles.tournamentSportInfo}>
                        <Text style={styles.tournamentIcon}>{tournament.sportIcon}</Text>
                        <View>
                          <Text style={styles.tournamentName}>{tournament.sportName}</Text>
                          <View style={styles.prizeRow}>
                            <Text style={styles.prizeLabel}>Prize Pool:</Text>
                            <Text style={styles.prizeValue}> {tournament.prizePool} 🪙</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.entryBadge}>
                        <Text style={styles.entryLabel}>Entry</Text>
                        <Text style={styles.entryValue}>{tournament.entryChips} 🪙</Text>
                      </View>
                    </View>

                    {/* Players Progress */}
                    <View style={styles.playersRow}>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${fillPercent}%`,
                              backgroundColor: isAlmostFull ? Colors.error : Colors.success,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.playersText, isAlmostFull && styles.playersTextFull]}>
                        {tournament.playersJoined}/{tournament.maxPlayers}
                        {isAlmostFull ? ' Almost Full!' : ' Players'}
                      </Text>
                    </View>

                    {/* Bottom Row */}
                    <View style={styles.tournamentBottom}>
                      <View style={styles.countdownRow}>
                        <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                        <Text style={styles.countdownText}>
                          Starts in{' '}
                          <Text style={styles.countdownValue}>
                            {formatCountdown(tournament.startsInSeconds)}
                          </Text>
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.joinButton}
                        onPress={() => handleJoin(tournament)}
                        activeOpacity={0.85}
                      >
                        <LinearGradient
                          colors={tournament.isSurprise ? ['#E040FB', '#9C27B0'] : ['#FFD700', '#B8860B']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.joinGradient}
                        >
                          <Text style={styles.joinText}>JOIN</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </LinearGradient>
                </View>
              );
            })
          )}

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
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  trophyContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  trophyEmoji: { fontSize: 28 },

  filterRow: {
    paddingBottom: 16,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  filterTabActive: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterTabTextActive: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textInverse,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  tournamentCard: {
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  tournamentGradient: { padding: 16 },
  surpriseBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    borderRadius: 8,
    overflow: 'hidden',
    zIndex: 1,
  },
  surpriseBadgeGradient: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  surpriseBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 1,
  },
  tournamentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  tournamentSportInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tournamentIcon: { fontSize: 36 },
  tournamentName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 3,
  },
  prizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prizeLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  prizeValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.gold,
  },
  entryBadge: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginRight: 8,
  },
  entryLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  entryValue: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  playersRow: {
    marginBottom: 14,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 3,
    marginBottom: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  playersText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  playersTextFull: {
    color: Colors.error,
    fontWeight: '700',
  },
  tournamentBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  countdownText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  countdownValue: {
    color: Colors.warning,
    fontWeight: '700',
  },
  joinButton: {
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  joinGradient: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  joinText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 1.5,
  },

  bottomSpacer: { height: 24 },
});
