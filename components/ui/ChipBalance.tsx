import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated as RNAnimated } from 'react-native';
import { Colors } from '../../constants/colors';

interface ChipBalanceProps {
  chips: number;
  size?: 'sm' | 'md' | 'lg';
  showPremium?: boolean;
}

const SIZE_CONFIG = {
  sm: { icon: 14, text: 13, padding: 4, gap: 3, borderRadius: 10 },
  md: { icon: 18, text: 16, padding: 6, gap: 5, borderRadius: 14 },
  lg: { icon: 26, text: 22, padding: 10, gap: 7, borderRadius: 18 },
} as const;

export default function ChipBalance({
  chips,
  size = 'md',
  showPremium = false,
}: ChipBalanceProps) {
  const config = SIZE_CONFIG[size];

  // Animated count-up/down
  const animatedValue = useRef(new RNAnimated.Value(chips)).current;
  const displayValue = useRef(chips);
  const [displayChips, setDisplayChips] = React.useState(chips);
  const scaleAnim = useRef(new RNAnimated.Value(1)).current;
  const prevChips = useRef(chips);

  useEffect(() => {
    if (chips === prevChips.current) return;

    const diff = chips - prevChips.current;
    const duration = Math.min(800, Math.abs(diff) * 40 + 200);

    // Scale bounce on change
    RNAnimated.sequence([
      RNAnimated.timing(scaleAnim, {
        toValue: diff > 0 ? 1.25 : 0.85,
        duration: 150,
        useNativeDriver: true,
      }),
      RNAnimated.spring(scaleAnim, {
        toValue: 1,
        damping: 10,
        stiffness: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Count animation
    const start = prevChips.current;
    const end = chips;
    const startTime = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * eased);
      setDisplayChips(current);
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        setDisplayChips(end);
      }
    };
    requestAnimationFrame(tick);

    prevChips.current = chips;
  }, [chips]);

  return (
    <RNAnimated.View
      style={[
        styles.container,
        {
          paddingHorizontal: config.padding * 1.5,
          paddingVertical: config.padding,
          borderRadius: config.borderRadius,
          gap: config.gap,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Text style={{ fontSize: config.icon }}>🪙</Text>
      <Text
        style={[
          styles.chipsText,
          {
            fontSize: config.text,
            color: Colors.gold,
          },
        ]}
      >
        {displayChips.toLocaleString()}
      </Text>
      {showPremium && (
        <>
          <Text style={[styles.divider, { fontSize: config.text }]}>|</Text>
          <Text style={{ fontSize: config.icon }}>💎</Text>
        </>
      )}
    </RNAnimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.chipBg,
    borderWidth: 1,
    borderColor: Colors.gold + '40',
  },
  chipsText: {
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  divider: {
    color: Colors.textMuted,
    fontWeight: '300',
  },
});
