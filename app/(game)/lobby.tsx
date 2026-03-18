import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import { SPORTS } from '../../constants/sports';
import { useAuthStore } from '../../stores/authStore';
import { useEconomyStore } from '../../stores/economyStore';
import { useGameStore } from '../../stores/gameStore';

const COUNTDOWN_START = 30;
const CHIP_COST = 2;

// Fake player pool names
const FAKE_PLAYERS = [
  'BlitzKing99', 'GoalGuru', 'HoopDreamer', 'IceRocket', 'FastBreakFan',
  'CricketCzar', 'TryScorer', 'AceServe', 'EaglePutt', 'KOKing',
];

function getRandomPlayers(count: number): string[] {
  const shuffled = [...FAKE_PLAYERS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function PlayerAvatar({ name, delay }: { name: string; delay: number }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();
    }, delay);
    return () => clearTimeout(timer);
  }, []);

  const initials = name.slice(0, 2).toUpperCase();
  const hue = name.charCodeAt(0) * 37 % 360;

  return (
    <Animated.View style={[styles.playerAvatar, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={[styles.avatarCircle, { backgroundColor: `hsl(${hue}, 60%, 30%)` }]}>
        <Text style={styles.avatarInitials}>{initials}</Text>
      </View>
      <Text style={styles.avatarName} numberOfLines={1}>{name}</Text>
    </Animated.View>
  );
}

export default function LobbyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sport: string }>();
  const sportId = (params.sport ?? 'soccer') as SportId;

  const { profile } = useAuthStore();
  const { chips, spendChips } = useEconomyStore();
  const { setGameStatus, setRoom } = useGameStore();

  const sport = SPORTS[sportId] ?? SPORTS.soccer;
  const theme = SportThemes[sportId] ?? SportThemes.soccer;

  const [countdown, setCountdown] = useState(COUNTDOWN_START);
  const [players, setPlayers] = useState<string[]>([profile?.username ?? 'You']);
  const [hasLeft, setHasLeft] = useState(false);

  const countdownAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for countdown
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Add fake players over time
  useEffect(() => {
    const fakePlayers = getRandomPlayers(6);
    const timers: ReturnType<typeof setTimeout>[] = [];

    fakePlayers.forEach((name, index) => {
      const timer = setTimeout(() => {
        setPlayers(prev => [...prev, name]);
      }, (index + 1) * 3000);
      timers.push(timer);
    });

    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  // Countdown timer
  useEffect(() => {
    if (hasLeft) return;

    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          // Navigate to game
          const fakeGameId = `game_${Date.now()}`;
          setGameStatus('active');
          setRoom({
            id: fakeGameId,
            sport_id: sportId,
            status: 'active',
            max_players: 20,
            chip_cost: CHIP_COST,
            starts_at: new Date().toISOString(),
            created_at: new Date().toISOString(),
          });
          router.replace(`/(game)/${fakeGameId}?sport=${sportId}` as any);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [hasLeft]);

  // Flash animation when countdown changes
  useEffect(() => {
    if (countdown <= 10 && countdown > 0) {
      Animated.sequence([
        Animated.timing(countdownAnim, { toValue: 1.2, duration: 100, useNativeDriver: true }),
        Animated.timing(countdownAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [countdown]);

  const handleLeave = () => {
    Alert.alert(
      'Leave Queue?',
      'Your chips will not be deducted. Are you sure?',
      [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => {
            setHasLeft(true);
            router.back();
          },
        },
      ]
    );
  };

  const countdownColor = countdown <= 5 ? Colors.error : countdown <= 10 ? Colors.warning : Colors.textPrimary;

  return (
    <LinearGradient
      colors={theme.gradient as [string, string]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safe}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleLeave} style={styles.leaveButton}>
            <Ionicons name="close" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.sportIcon}>{sport.icon}</Text>
            <Text style={styles.sportName}>{sport.name}</Text>
          </View>
          <View style={styles.headerRight} />
        </View>

        {/* Main Content */}
        <View style={styles.content}>

          {/* Countdown */}
          <View style={styles.countdownSection}>
            <Text style={styles.countdownLabel}>Game starts in</Text>
            <Animated.Text
              style={[
                styles.countdownNumber,
                { color: countdownColor, transform: [{ scale: countdownAnim }] },
              ]}
            >
              {countdown}
            </Animated.Text>
            <Text style={styles.countdownUnit}>seconds</Text>

            {/* Progress bar */}
            <View style={styles.countdownBar}>
              <Animated.View
                style={[
                  styles.countdownFill,
                  {
                    width: `${(countdown / COUNTDOWN_START) * 100}%`,
                    backgroundColor: countdownColor,
                  },
                ]}
              />
            </View>
          </View>

          {/* Chip Cost Notice */}
          <View style={styles.chipNotice}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.warning} />
            <Text style={styles.chipNoticeText}>
              <Text style={styles.chipNoticeBold}>{CHIP_COST} chips</Text> will be deducted when the game starts
            </Text>
          </View>

          {/* Players */}
          <View style={styles.playersSection}>
            <View style={styles.playersSectionHeader}>
              <Text style={styles.playersSectionTitle}>Players in Lobby</Text>
              <View style={styles.playerCountBadge}>
                <View style={styles.onlineDot} />
                <Text style={styles.playerCountText}>{players.length} joined</Text>
              </View>
            </View>

            <Text style={styles.botsNote}>
              {players.length < 10 ? `${10 - players.length} bot(s) will fill remaining spots` : 'Lobby almost full!'}
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.playersList}
            >
              {players.map((name, index) => (
                <PlayerAvatar
                  key={`${name}-${index}`}
                  name={name}
                  delay={index === 0 ? 0 : 200}
                />
              ))}
            </ScrollView>
          </View>
        </View>

        {/* Leave Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            onPress={handleLeave}
            activeOpacity={0.85}
            style={styles.leaveFullButton}
          >
            <View style={styles.leaveFullButtonInner}>
              <Ionicons name="exit-outline" size={20} color={Colors.error} />
              <Text style={styles.leaveFullButtonText}>LEAVE QUEUE</Text>
            </View>
          </TouchableOpacity>
        </View>

      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  leaveButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  sportIcon: { fontSize: 32 },
  sportName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  headerRight: { width: 40 },

  content: {
    flex: 1,
    paddingHorizontal: 16,
  },

  countdownSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  countdownLabel: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  countdownNumber: {
    fontSize: 88,
    fontWeight: '900',
    color: '#fff',
    lineHeight: 96,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
  countdownUnit: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
    marginBottom: 16,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  countdownBar: {
    width: '80%',
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  countdownFill: {
    height: '100%',
    borderRadius: 3,
  },

  chipNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,183,77,0.3)',
  },
  chipNoticeText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    flex: 1,
  },
  chipNoticeBold: {
    color: Colors.gold,
    fontWeight: '700',
  },

  playersSection: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  playersSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  playersSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },
  playerCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.success,
  },
  playerCountText: {
    fontSize: 13,
    color: Colors.success,
    fontWeight: '700',
  },
  botsNote: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 14,
    fontStyle: 'italic',
  },
  playersList: {
    gap: 12,
    paddingRight: 8,
  },
  playerAvatar: {
    alignItems: 'center',
    width: 60,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: 5,
  },
  avatarInitials: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  avatarName: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    fontWeight: '500',
  },

  footer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 12,
  },
  leaveFullButton: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.errorDark,
    backgroundColor: 'rgba(197,0,0,0.15)',
  },
  leaveFullButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    gap: 8,
  },
  leaveFullButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.error,
    letterSpacing: 1.5,
  },
});
