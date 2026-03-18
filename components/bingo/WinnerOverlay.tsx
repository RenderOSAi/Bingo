import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { Colors } from '../../constants/colors';

interface WinnerOverlayProps {
  isWinner: boolean;
  winnerName: string;
  chipsEarned: number;
  onContinue: () => void;
  visible: boolean;
}

export default function WinnerOverlay({
  isWinner,
  winnerName,
  chipsEarned,
  onContinue,
  visible,
}: WinnerOverlayProps) {
  const overlayOpacity = useSharedValue(0);
  const contentScale = useSharedValue(0.5);
  const contentOpacity = useSharedValue(0);
  const titleScale = useSharedValue(0.8);
  const chipsScale = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      overlayOpacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.ease) });
      contentOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
      contentScale.value = withSequence(
        withSpring(1.08, { damping: 8, stiffness: 250 }),
        withSpring(0.97, { damping: 10, stiffness: 300 }),
        withSpring(1.0, { damping: 12, stiffness: 300 }),
      );
      titleScale.value = withSequence(
        withSpring(1.2, { damping: 6, stiffness: 200 }),
        withSpring(0.95, { damping: 10, stiffness: 300 }),
        withSpring(1.0, { damping: 12, stiffness: 300 }),
      );
      setTimeout(() => {
        chipsScale.value = withSpring(1, { damping: 10, stiffness: 250 });
      }, 400);
    } else {
      overlayOpacity.value = withTiming(0, { duration: 200 });
      contentScale.value = withTiming(0.5, { duration: 200 });
      contentOpacity.value = withTiming(0, { duration: 200 });
      chipsScale.value = 0;
    }
  }, [visible]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: contentScale.value }],
    opacity: contentOpacity.value,
  }));

  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: titleScale.value }],
  }));

  const chipsStyle = useAnimatedStyle(() => ({
    transform: [{ scale: chipsScale.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.overlay, overlayStyle]}>
        <Animated.View
          style={[
            styles.card,
            { borderColor: isWinner ? Colors.gold : Colors.error },
            contentStyle,
          ]}
        >
          {/* Top accent bar */}
          <View
            style={[
              styles.accentBar,
              { backgroundColor: isWinner ? Colors.gold : Colors.error },
            ]}
          />

          {/* Emoji */}
          <Animated.Text style={[styles.emoji, titleStyle]}>
            {isWinner ? '🎉' : '😔'}
          </Animated.Text>

          {/* Main title */}
          <Animated.Text
            style={[
              styles.title,
              { color: isWinner ? Colors.gold : Colors.textPrimary },
              titleStyle,
            ]}
          >
            {isWinner ? 'BINGO!' : `${winnerName}`}
          </Animated.Text>

          {/* Subtitle */}
          <Text style={styles.subtitle}>
            {isWinner ? 'You got it!' : 'got BINGO!'}
          </Text>

          {/* Chip reward or message */}
          <Animated.View
            style={[
              styles.chipsContainer,
              {
                backgroundColor: isWinner
                  ? 'rgba(255,215,0,0.12)'
                  : 'rgba(255,82,82,0.1)',
                borderColor: isWinner ? Colors.gold + '50' : Colors.error + '50',
              },
              chipsStyle,
            ]}
          >
            {isWinner ? (
              <Text style={styles.chipsText}>
                🪙 You won{' '}
                <Text style={{ color: Colors.gold, fontWeight: '900' }}>
                  {chipsEarned}
                </Text>{' '}
                chips!
              </Text>
            ) : (
              <Text style={[styles.chipsText, { color: Colors.textSecondary }]}>
                Better luck next time! 🍀
              </Text>
            )}
          </Animated.View>

          {/* Continue button */}
          <TouchableOpacity
            style={[
              styles.continueButton,
              { backgroundColor: isWinner ? Colors.gold : Colors.surface },
            ]}
            onPress={onContinue}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.continueText,
                { color: isWinner ? Colors.textInverse : Colors.textPrimary },
              ]}
            >
              Continue
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    paddingBottom: 28,
  },
  accentBar: {
    width: '100%',
    height: 6,
    marginBottom: 24,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  title: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginBottom: 20,
    textAlign: 'center',
  },
  chipsContainer: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 24,
    marginHorizontal: 20,
  },
  chipsText: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  continueButton: {
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 30,
    marginHorizontal: 20,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  continueText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
