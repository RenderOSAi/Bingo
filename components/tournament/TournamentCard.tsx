import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import SportBadge from '../ui/SportBadge';
import CountdownTimer from '../ui/CountdownTimer';

interface Tournament {
  id: string;
  name: string;
  sportId: string;
  entryCost: number;
  prizePool: number;
  playersJoined: number;
  maxPlayers: number;
  startsAt: string; // ISO date string
  isSurprise: boolean;
}

interface TournamentCardProps {
  tournament: Tournament;
  onJoin: () => void;
}

function useCountdown(startsAt: string) {
  const [secondsLeft, setSecondsLeft] = React.useState(() => {
    return Math.max(0, Math.floor((new Date(startsAt).getTime() - Date.now()) / 1000));
  });

  React.useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((new Date(startsAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [startsAt]);

  return secondsLeft;
}

function formatTimeLabel(seconds: number): string {
  if (seconds <= 0) return 'Starting!';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function TournamentCard({ tournament, onJoin }: TournamentCardProps) {
  const {
    name,
    sportId,
    entryCost,
    prizePool,
    playersJoined,
    maxPlayers,
    startsAt,
    isSurprise,
  } = tournament;

  const theme = useMemo(() => {
    const id = sportId as SportId;
    return SportThemes[id] ?? SportThemes.soccer;
  }, [sportId]);

  const secondsLeft = useCountdown(startsAt);
  const totalSeconds = useMemo(() => {
    return Math.max(0, Math.floor((new Date(startsAt).getTime() - Date.now()) / 1000) + secondsLeft);
  }, [startsAt]);

  const fillPercent = maxPlayers > 0 ? playersJoined / maxPlayers : 0;
  const isFull = playersJoined >= maxPlayers;
  const isStartingSoon = secondsLeft < 300; // < 5 minutes

  const gradColors = theme.gradient as [string, string, ...string[]];

  return (
    <View
      style={[
        styles.card,
        { borderColor: theme.primary + '60', shadowColor: theme.primary },
      ]}
    >
      {/* Header gradient */}
      <LinearGradient
        colors={gradColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <SportBadge sportId={sportId} size="sm" showName={false} />
          <View style={styles.headerTextWrap}>
            <Text style={styles.tournamentName} numberOfLines={1}>
              {name}
            </Text>
            {isSurprise && (
              <View style={styles.surpriseBadge}>
                <Text style={styles.surpriseText}>SURPRISE 🎁</Text>
              </View>
            )}
          </View>
        </View>

        {/* Countdown timer */}
        <View style={styles.headerRight}>
          <Text style={styles.startsInLabel}>Starts in</Text>
          <Text
            style={[
              styles.countdownText,
              { color: isStartingSoon ? Colors.error : Colors.gold },
            ]}
          >
            {formatTimeLabel(secondsLeft)}
          </Text>
        </View>
      </LinearGradient>

      {/* Body */}
      <View style={styles.body}>
        {/* Prize pool */}
        <View style={styles.prizeRow}>
          <Text style={styles.prizeLabel}>Prize Pool</Text>
          <Text style={styles.prizeValue}>🏆 {prizePool.toLocaleString()} chips</Text>
        </View>

        {/* Players progress */}
        <View style={styles.playersRow}>
          <View style={styles.playersInfo}>
            <Text style={styles.playersLabel}>Players</Text>
            <Text style={styles.playersCount}>
              <Text style={{ color: Colors.gold, fontWeight: '700' }}>{playersJoined}</Text>
              <Text style={styles.playersCountMuted}>/{maxPlayers}</Text>
            </Text>
          </View>
          {isFull && (
            <View style={styles.fullBadge}>
              <Text style={styles.fullText}>FULL</Text>
            </View>
          )}
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(fillPercent * 100, 100)}%`,
                backgroundColor: fillPercent >= 1 ? Colors.error : theme.primary,
              },
            ]}
          />
        </View>

        {/* Entry cost + Join button */}
        <View style={styles.footer}>
          <View style={styles.entryCostWrap}>
            <Text style={styles.entryCostLabel}>Entry</Text>
            <Text style={styles.entryCostValue}>🪙 {entryCost} chips</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.joinButton,
              {
                backgroundColor: isFull ? Colors.textMuted : Colors.gold,
                opacity: isFull ? 0.5 : 1,
              },
            ]}
            onPress={onJoin}
            disabled={isFull}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.joinText,
                { color: isFull ? Colors.textPrimary : Colors.textInverse },
              ]}
            >
              {isFull ? 'FULL' : 'JOIN'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
    marginVertical: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerTextWrap: {
    flex: 1,
  },
  tournamentName: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  surpriseBadge: {
    marginTop: 3,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  surpriseText: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerRight: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  startsInLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '500',
  },
  countdownText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  body: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  prizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prizeLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  prizeValue: {
    color: Colors.gold,
    fontSize: 15,
    fontWeight: '800',
  },
  playersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playersInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playersLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  playersCount: {
    fontSize: 13,
    color: Colors.textPrimary,
  },
  playersCountMuted: {
    color: Colors.textMuted,
    fontWeight: '500',
  },
  fullBadge: {
    backgroundColor: Colors.error + '22',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.error + '60',
  },
  fullText: {
    color: Colors.error,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.cellDefault,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  entryCostWrap: {
    gap: 2,
  },
  entryCostLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '500',
  },
  entryCostValue: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  joinButton: {
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 22,
  },
  joinText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
