import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, SportThemes, SportId } from '../../constants/colors';

interface BallDisplayProps {
  item: string | null;
  isAnimating: boolean;
  sportId: string;
}

export default function BallDisplay({
  item,
  isAnimating,
  sportId,
}: BallDisplayProps) {
  const theme = useMemo(() => {
    const id = sportId as SportId;
    return SportThemes[id] ?? SportThemes.soccer;
  }, [sportId]);

  const translateY = useSharedValue(60);
  const scale = useSharedValue(0.5);
  const opacity = useSharedValue(0);
  const glowScale = useSharedValue(1);

  useEffect(() => {
    if (item && isAnimating) {
      // Reset
      translateY.value = 60;
      scale.value = 0.5;
      opacity.value = 0;

      // Slide up + bounce entrance
      translateY.value = withSpring(0, { damping: 12, stiffness: 200 });
      scale.value = withSequence(
        withSpring(1.15, { damping: 8, stiffness: 250 }),
        withSpring(0.95, { damping: 10, stiffness: 300 }),
        withSpring(1.0, { damping: 12, stiffness: 300 }),
      );
      opacity.value = withTiming(1, {
        duration: 180,
        easing: Easing.out(Easing.ease),
      });

      // Pulse glow
      glowScale.value = withSequence(
        withTiming(1.3, { duration: 400, easing: Easing.out(Easing.ease) }),
        withTiming(1.0, { duration: 400, easing: Easing.inOut(Easing.ease) }),
      );
    } else if (!item) {
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [item, isAnimating]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
    opacity: 0.35,
  }));

  if (!item) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.waitingText}>Waiting for next call...</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {/* Glow ring behind */}
      <Animated.View
        style={[
          styles.glowRing,
          { backgroundColor: theme.primary + '40' },
          glowStyle,
        ]}
      />

      <Animated.View style={[styles.container, containerStyle]}>
        <LinearGradient
          colors={[theme.gradient[0], theme.gradient[1], theme.primary] as [string, string, ...string[]]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.gradient}
        >
          {/* Inner glow border */}
          <View style={[styles.innerBorder, { borderColor: theme.secondary + '80' }]}>
            <Text
              style={styles.itemText}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {item}
            </Text>
          </View>
        </LinearGradient>
      </Animated.View>

      <Animated.View style={[styles.subtitleWrapper, { opacity: opacity }]}>
        <Text style={styles.subtitle}>Tap your card if you have it!</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  waitingText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  glowRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    alignSelf: 'center',
  },
  container: {
    width: 180,
    height: 180,
    borderRadius: 90,
    overflow: 'hidden',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 12,
  },
  gradient: {
    flex: 1,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  innerBorder: {
    flex: 1,
    width: '100%',
    borderRadius: 86,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  itemText: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 24,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  subtitleWrapper: {
    marginTop: 14,
    paddingHorizontal: 20,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,215,0,0.12)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gold + '40',
  },
  subtitle: {
    color: Colors.gold,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});
