import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Colors, SportThemes, SportId } from '../../constants/colors';
import BingoCell from './BingoCell';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_PADDING = 12;
const CARD_WIDTH = SCREEN_WIDTH - 32;

const COLUMN_HEADERS = ['B', 'I', 'N', 'G', 'O'];

interface BingoCardProps {
  card: string[][];
  marked: boolean[][];
  onCellPress: (row: number, col: number) => void;
  disabled: boolean;
  sportId: string;
  calledItems: string[];
}

export default function BingoCard({
  card,
  marked,
  onCellPress,
  disabled,
  sportId,
  calledItems,
}: BingoCardProps) {
  const theme = useMemo(() => {
    const id = sportId as SportId;
    return SportThemes[id] ?? SportThemes.soccer;
  }, [sportId]);

  const calledSet = useMemo(() => new Set(calledItems), [calledItems]);

  return (
    <View
      style={[
        styles.cardContainer,
        {
          borderColor: theme.primary,
          shadowColor: theme.primary,
        },
      ]}
    >
      {/* Column Headers */}
      <View style={styles.headerRow}>
        {COLUMN_HEADERS.map((letter) => (
          <View key={letter} style={styles.headerCell}>
            <Text style={[styles.headerText, { color: Colors.gold }]}>
              {letter}
            </Text>
          </View>
        ))}
      </View>

      {/* Grid rows */}
      {card.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((cellText, colIndex) => {
            const isFreeSpace = rowIndex === 2 && colIndex === 2;
            const isMarked = marked[rowIndex]?.[colIndex] ?? isFreeSpace;
            const isRecentlyCall =
              !isFreeSpace && calledSet.has(cellText) && !isMarked;

            return (
              <BingoCell
                key={`${rowIndex}-${colIndex}`}
                text={cellText}
                isMarked={isMarked}
                isFreeSpace={isFreeSpace}
                isRecentlyCall={isRecentlyCall}
                onPress={() => onCellPress(rowIndex, colIndex)}
                disabled={disabled}
                sportColor={theme.primary}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: CARD_WIDTH,
    alignSelf: 'center',
    backgroundColor: Colors.cardBg,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: CARD_PADDING,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  headerCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 0,
  },
});
