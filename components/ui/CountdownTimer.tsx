import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated as RNAnimated } from 'react-native';
import { Colors } from '../../constants/colors';

interface CountdownTimerProps {
  seconds: number;
  totalSeconds: number;
  size?: number;
  color?: string;
}

export default function CountdownTimer({
  seconds,
  totalSeconds,
  size = 60,
  color = Colors.gold,
}: CountdownTimerProps) {
  const progress = totalSeconds > 0 ? seconds / totalSeconds : 0;
  const animatedProgress = useRef(new RNAnimated.Value(progress)).current;
  const scaleAnim = useRef(new RNAnimated.Value(1)).current;
  const isUrgent = seconds <= 5 && seconds > 0;

  useEffect(() => {
    const newProgress = totalSeconds > 0 ? seconds / totalSeconds : 0;
    RNAnimated.timing(animatedProgress, {
      toValue: newProgress,
      duration: 950,
      useNativeDriver: false,
    }).start();
  }, [seconds, totalSeconds]);

  useEffect(() => {
    if (isUrgent) {
      RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(scaleAnim, {
            toValue: 1.1,
            duration: 300,
            useNativeDriver: true,
          }),
          RNAnimated.timing(scaleAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      scaleAnim.setValue(1);
    }
  }, [isUrgent]);

  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;

  // We simulate SVG-like circular progress using border tricks
  // Using two half-circle views rotated based on progress
  const urgentColor = seconds <= 5 ? Colors.error : seconds <= 10 ? Colors.warning : color;

  const trackThickness = Math.max(4, size * 0.08);
  const innerSize = size - trackThickness * 2;

  // Animated border color
  const borderColor = isUrgent ? Colors.error : color;

  return (
    <RNAnimated.View
      style={[
        styles.wrapper,
        { width: size, height: size },
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      {/* Track ring (background) */}
      <View
        style={[
          styles.track,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: trackThickness,
            borderColor: Colors.surface,
          },
        ]}
      />

      {/* Progress arc — simulated with overflow clip and rotation */}
      <ProgressArc
        progress={animatedProgress}
        size={size}
        thickness={trackThickness}
        color={urgentColor}
        circumference={circumference}
        radius={radius}
      />

      {/* Center text */}
      <View style={[styles.center, { width: innerSize, height: innerSize }]}>
        <Text
          style={[
            styles.timerText,
            {
              fontSize: size * 0.3,
              color: urgentColor,
            },
          ]}
        >
          {Math.max(0, seconds)}
        </Text>
      </View>
    </RNAnimated.View>
  );
}

interface ProgressArcProps {
  progress: RNAnimated.Value;
  size: number;
  thickness: number;
  color: string;
  circumference: number;
  radius: number;
}

function ProgressArc({ progress, size, thickness, color, circumference, radius }: ProgressArcProps) {
  // We use a clip-based approach: two half-circles
  // Left half: always visible for >50%, right half: rotated based on progress
  const half = size / 2;

  // Convert progress (0-1) to degrees (0-360)
  const degrees = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
    extrapolate: 'clamp',
  });

  // For the right half-circle clip approach:
  const rightRotation = progress.interpolate({
    inputRange: [0, 0.5, 0.5001, 1],
    outputRange: ['0deg', '0deg', '180deg', '360deg'],
    extrapolate: 'clamp',
  });

  const leftOpacity = progress.interpolate({
    inputRange: [0, 0.4999, 0.5, 1],
    outputRange: [0, 0, 1, 1],
    extrapolate: 'clamp',
  });

  const rightInnerRotation = progress.interpolate({
    inputRange: [0, 0.5],
    outputRange: ['0deg', '180deg'],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={[
        StyleSheet.absoluteFillObject,
        { width: size, height: size },
      ]}
    >
      {/* Right half */}
      <View
        style={[
          styles.halfCircleContainer,
          { width: half, height: size, left: half },
        ]}
      >
        <RNAnimated.View
          style={[
            styles.halfCircle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: thickness,
              borderColor: color,
              transform: [{ rotate: rightInnerRotation }],
            },
          ]}
        />
      </View>

      {/* Left half — only shows when progress > 50% */}
      <RNAnimated.View
        style={[
          styles.halfCircleContainer,
          { width: half, height: size, left: 0, opacity: leftOpacity },
        ]}
      >
        <View
          style={[
            styles.halfCircle,
            {
              width: size,
              height: size,
              left: 0,
              borderRadius: size / 2,
              borderWidth: thickness,
              borderColor: color,
            },
          ]}
        />
      </RNAnimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: Colors.background,
  },
  timerText: {
    fontWeight: '800',
    textAlign: 'center',
  },
  halfCircleContainer: {
    position: 'absolute',
    overflow: 'hidden',
  },
  halfCircle: {
    position: 'absolute',
  },
});
