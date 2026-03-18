import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import { SPORTS } from '../../constants/sports';

interface SportBadgeProps {
  sportId: string;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

const SIZE_CONFIG = {
  sm: { iconSize: 14, fontSize: 10, padding: 4, borderRadius: 8, gap: 3 },
  md: { iconSize: 20, fontSize: 13, padding: 6, borderRadius: 12, gap: 5 },
  lg: { iconSize: 28, fontSize: 16, padding: 10, borderRadius: 16, gap: 7 },
} as const;

export default function SportBadge({
  sportId,
  size = 'md',
  showName = false,
}: SportBadgeProps) {
  const config = SIZE_CONFIG[size];
  const id = sportId as SportId;
  const theme = SportThemes[id] ?? SportThemes.soccer;
  const sport = SPORTS[id];
  const icon = theme.icon;
  const name = sport?.shortName ?? sportId;

  const gradientColors = theme.gradient as [string, string, ...string[]];

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.badge,
        {
          paddingHorizontal: config.padding * 1.5,
          paddingVertical: config.padding,
          borderRadius: config.borderRadius,
          gap: config.gap,
          borderColor: theme.primary + '80',
        },
      ]}
    >
      <Text style={{ fontSize: config.iconSize }}>{icon}</Text>
      {showName && (
        <Text
          style={[
            styles.nameText,
            {
              fontSize: config.fontSize,
              color: Colors.textPrimary,
            },
          ]}
          numberOfLines={1}
        >
          {name}
        </Text>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  nameText: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
