import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
  withTiming,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Colors } from '../../constants/colors';

interface BingoCellProps {
  text: string;
  isMarked: boolean;
  isFreeSpace: boolean;
  isRecentlyCall: boolean;
  onPress: () => void;
  disabled: boolean;
  sportColor: string;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function BingoCell({
  text,
  isMarked,
  isFreeSpace,
  isRecentlyCall,
  onPress,
  disabled,
  sportColor,
}: BingoCellProps) {
  const scale = useSharedValue(1);
  const markScale = useSharedValue(isFreeSpace ? 1 : 0);
  const markOpacity = useSharedValue(isFreeSpace ? 1 : 0);
  const glowOpacity = useSharedValue(0);
  const prevMarked = useRef(isMarked);

  useEffect(() => {
    if (isMarked && !prevMarked.current && !isFreeSpace) {
      // Bounce animation when newly marked
      markScale.value = withSequence(
        withSpring(1.3, { damping: 6, stiffness: 300 }),
        withSpring(0.9, { damping: 8, stiffness: 400 }),
        withSpring(1.0, { damping: 10, stiffness: 300 }),
      );
      markOpacity.value = withTiming(1, { duration: 150 });

      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    }
    prevMarked.current = isMarked;
  }, [isMarked]);

  useEffect(() => {
    if (isRecentlyCall && !isMarked) {
      glowOpacity.value = withSequence(
        withTiming(1, { duration: 300, easing: Easing.out(Easing.ease) }),
        withTiming(0.5, { duration: 400, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.5, { duration: 400 }),
      );
    } else {
      glowOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [isRecentlyCall, isMarked]);

  const pressIn = () => {
    scale.value = withSpring(0.92, { damping: 12, stiffness: 400 });
  };

  const pressOut = () => {
    scale.value = withSpring(1.0, { damping: 10, stiffness: 300 });
  };

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const markStyle = useAnimatedStyle(() => ({
    transform: [{ scale: markScale.value }],
    opacity: markOpacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const cellBg = isFreeSpace
    ? Colors.freeSpace
    : isMarked
    ? Colors.cellMarked
    : Colors.cellDefault;

  const textColor = isFreeSpace
    ? '#0f0f1a'
    : isMarked
    ? Colors.cellMarkedText
    : Colors.textPrimary;

  return (
    <AnimatedTouchable
      style={[styles.cell, { backgroundColor: cellBg }, containerStyle]}
      onPress={() => {
        if (!disabled && !isFreeSpace && !isMarked) {
          onPress();
        }
      }}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={disabled || isFreeSpace || isMarked}
      activeOpacity={0.9}
    >
      {/* Recently called glow border */}
      {isRecentlyCall && !isMarked && (
        <Animated.View
          style={[
            styles.glowBorder,
            { borderColor: sportColor },
            glowStyle,
          ]}
        />
      )}

      <Text
        style={[styles.cellText, { color: textColor }]}
        numberOfLines={3}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {isFreeSpace ? 'FREE' : text}
      </Text>

      {/* Daub/stamp overlay when marked */}
      {(isMarked || isFreeSpace) && (
        <Animated.View
          style={[
            styles.daubOverlay,
            {
              backgroundColor: isFreeSpace
                ? 'rgba(0,0,0,0.15)'
                : 'rgba(0,0,0,0.12)',
            },
            markStyle,
          ]}
        >
          <View
            style={[
              styles.daubCircle,
              {
                borderColor: isFreeSpace
                  ? 'rgba(0,0,0,0.3)'
                  : 'rgba(0,0,0,0.2)',
              },
            ]}
          />
        </Animated.View>
      )}
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    margin: 2,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 3,
    minHeight: 52,
    overflow: 'hidden',
    position: 'relative',
  },
  cellText: {
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 11,
    zIndex: 1,
  },
  glowBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 6,
    borderWidth: 2,
  },
  daubOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  daubCircle: {
    width: '80%',
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2,
  },
});
