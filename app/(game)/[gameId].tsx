import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import { SPORTS } from '../../constants/sports';
import { useGameStore } from '../../stores/gameStore';
import BingoCard from '../../components/bingo/BingoCard';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CALL_INTERVAL_MS = 4000;

// Generate a random 5x5 bingo card from sport call items
function generateCard(callItems: string[]): string[][] {
  const shuffled = [...callItems].sort(() => Math.random() - 0.5);
  const card: string[][] = [];
  let idx = 0;
  for (let row = 0; row < 5; row++) {
    const rowArr: string[] = [];
    for (let col = 0; col < 5; col++) {
      if (row === 2 && col === 2) {
        rowArr.push('FREE');
      } else {
        rowArr.push(shuffled[idx++] ?? '?');
      }
    }
    card.push(rowArr);
  }
  return card;
}

function generateInitialMarked(): boolean[][] {
  return Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) => row === 2 && col === 2)
  );
}

function checkBingo(marked: boolean[][]): boolean {
  // Rows
  for (let r = 0; r < 5; r++) {
    if (marked[r].every(Boolean)) return true;
  }
  // Columns
  for (let c = 0; c < 5; c++) {
    if (marked.every(row => row[c])) return true;
  }
  // Diagonals
  if ([0, 1, 2, 3, 4].every(i => marked[i][i])) return true;
  if ([0, 1, 2, 3, 4].every(i => marked[i][4 - i])) return true;
  return false;
}

export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ gameId: string; sport: string }>();
  const sportId = (params.sport ?? 'soccer') as SportId;

  const sport = SPORTS[sportId] ?? SPORTS.soccer;
  const theme = SportThemes[sportId] ?? SportThemes.soccer;

  const { calledItems, addCalledItem, markCell, myCard, setCard, currentCall } = useGameStore();

  const [card, setLocalCard] = useState<string[][]>(() => generateCard(sport.callItems));
  const [marked, setMarked] = useState<boolean[][]>(() => generateInitialMarked());
  const [hasBingo, setHasBingo] = useState(false);
  const [bingoShown, setBingoShown] = useState(false);
  const [callProgress, setCallProgress] = useState(1);
  const [playerCount] = useState(Math.floor(Math.random() * 20) + 12);
  const [gameEnded, setGameEnded] = useState(false);

  const callIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bingoFlashAnim = useRef(new Animated.Value(1)).current;
  const callSlideAnim = useRef(new Animated.Value(0)).current;
  const callFadeAnim = useRef(new Animated.Value(1)).current;

  const allCallItems = sport.callItems;
  const calledSet = new Set(calledItems);

  // Animate new call
  const animateNewCall = useCallback(() => {
    callSlideAnim.setValue(40);
    callFadeAnim.setValue(0);
    Animated.parallel([
      Animated.timing(callSlideAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
      Animated.timing(callFadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
  }, []);

  // Auto-calling items
  useEffect(() => {
    const remaining = allCallItems.filter(item => !calledSet.has(item));

    const makeCall = () => {
      const stillRemaining = allCallItems.filter(item => !calledSet.has(item));
      if (stillRemaining.length === 0) {
        clearIntervals();
        return;
      }
      const randomItem = stillRemaining[Math.floor(Math.random() * stillRemaining.length)];
      addCalledItem(randomItem);
      animateNewCall();
      setCallProgress(0);
    };

    callIntervalRef.current = setInterval(makeCall, CALL_INTERVAL_MS);

    // Progress bar tick
    progressIntervalRef.current = setInterval(() => {
      setCallProgress(p => Math.min(p + (100 / (CALL_INTERVAL_MS / 100)), 100));
    }, 100);

    // First call immediately
    makeCall();

    return clearIntervals;
  }, []);

  const clearIntervals = () => {
    if (callIntervalRef.current) clearInterval(callIntervalRef.current);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
  };

  // Auto-mark called items
  useEffect(() => {
    if (!currentCall || currentCall === 'FREE') return;
    const newMarked = marked.map((row, rIdx) =>
      row.map((cell, cIdx) => {
        if (cell) return true;
        return card[rIdx]?.[cIdx] === currentCall;
      })
    );
    setMarked(newMarked);
    if (checkBingo(newMarked)) {
      setHasBingo(true);
      startBingoFlash();
    }
  }, [currentCall]);

  const startBingoFlash = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bingoFlashAnim, { toValue: 0.5, duration: 300, useNativeDriver: true }),
        Animated.timing(bingoFlashAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ])
    ).start();
  };

  const handleCellPress = (row: number, col: number) => {
    if (gameEnded) return;
    const cellText = card[row]?.[col];
    if (!cellText || !calledSet.has(cellText)) return;
    const newMarked = marked.map((r, rIdx) =>
      r.map((cell, cIdx) => (rIdx === row && cIdx === col ? true : cell))
    );
    setMarked(newMarked);
    if (checkBingo(newMarked)) {
      setHasBingo(true);
      startBingoFlash();
    }
  };

  const handleBingo = () => {
    if (!hasBingo || bingoShown) return;
    setBingoShown(true);
    clearIntervals();
    setGameEnded(true);
    router.replace(`/(game)/results?sport=${sportId}&won=true&calls=${calledItems.length}` as any);
  };

  return (
    <LinearGradient colors={[theme.gradient[0], theme.gradient[1], '#0f0f1a'] as [string, string, string]} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.sportIconSmall}>{sport.icon}</Text>
            <Text style={styles.sportNameSmall}>{sport.shortName}</Text>
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.calledCount}>{calledItems.length} Called</Text>
          </View>
          <View style={styles.headerRight}>
            <Ionicons name="people-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.playerCountText}>{playerCount} playing</Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          bounces={false}
        >
          {/* Current Call Display */}
          <View style={styles.currentCallSection}>
            <Text style={styles.currentCallLabel}>Just Called</Text>
            <Animated.Text
              style={[
                styles.currentCallText,
                {
                  opacity: callFadeAnim,
                  transform: [{ translateY: callSlideAnim }],
                  color: theme.accent ?? Colors.gold,
                },
              ]}
              numberOfLines={2}
              adjustsFontSizeToFit
            >
              {currentCall ?? '...'}
            </Animated.Text>

            {/* Call timer progress bar */}
            <View style={styles.callTimerBar}>
              <View style={[styles.callTimerFill, { width: `${callProgress}%`, backgroundColor: theme.accent ?? Colors.gold }]} />
            </View>
          </View>

          {/* Bingo Card */}
          <BingoCard
            card={card}
            marked={marked}
            onCellPress={handleCellPress}
            disabled={gameEnded}
            sportId={sportId}
            calledItems={calledItems}
          />

          {/* Previous Calls */}
          <View style={styles.prevCallsSection}>
            <Text style={styles.prevCallsTitle}>Previous Calls</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.prevCallsList}
            >
              {[...calledItems].reverse().slice(0, 20).map((item, idx) => (
                <View key={`${item}-${idx}`} style={[styles.prevCallChip, idx === 0 && styles.prevCallChipLatest]}>
                  <Text style={[styles.prevCallText, idx === 0 && styles.prevCallTextLatest]}>
                    {item}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>

          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* Bingo Button */}
        {hasBingo && !bingoShown && (
          <View style={styles.bingoButtonContainer}>
            <TouchableOpacity onPress={handleBingo} activeOpacity={0.85}>
              <Animated.View style={{ opacity: bingoFlashAnim }}>
                <LinearGradient
                  colors={['#FFD700', '#FF9500', '#FF6B00']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.bingoButton}
                >
                  <Text style={styles.bingoButtonText}>🎉 {sport.bingoName}</Text>
                </LinearGradient>
              </Animated.View>
            </TouchableOpacity>
          </View>
        )}

      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 8, paddingTop: 8 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  sportIconSmall: { fontSize: 20 },
  sportNameSmall: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  calledCount: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.gold,
    letterSpacing: 0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    justifyContent: 'flex-end',
  },
  playerCountText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },

  currentCallSection: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  currentCallLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  currentCallText: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.gold,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    minHeight: 44,
    maxWidth: SCREEN_WIDTH - 32,
  },
  callTimerBar: {
    width: '70%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 10,
  },
  callTimerFill: {
    height: '100%',
    borderRadius: 2,
  },

  prevCallsSection: {
    marginTop: 16,
    paddingLeft: 8,
  },
  prevCallsTitle: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  prevCallsList: {
    paddingHorizontal: 8,
    gap: 6,
    paddingBottom: 4,
  },
  prevCallChip: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  prevCallChipLatest: {
    backgroundColor: 'rgba(255,215,0,0.15)',
    borderColor: Colors.goldDark,
  },
  prevCallText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  prevCallTextLatest: {
    color: Colors.gold,
    fontWeight: '700',
  },

  bottomSpacer: { height: 80 },

  bingoButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 8,
  },
  bingoButton: {
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
    elevation: 16,
  },
  bingoButtonText: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 3,
  },
});
