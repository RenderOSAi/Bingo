import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Economy } from '../../constants/economy';
import { useEconomyStore } from '../../stores/economyStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 16 * 2 - 10) / 2;

const IAP_PACKS = Economy.IAP_PRODUCTS.filter(p => !('isSubscription' in p));
const VIP_PACK = Economy.IAP_PRODUCTS.find(p => 'isSubscription' in p);

function handlePurchase(productId: string, name: string) {
  Alert.alert(
    'Purchase',
    `Purchasing ${name}... (RevenueCat integration pending)`,
    [{ text: 'OK' }]
  );
}

export default function ShopScreen() {
  const { chips, canClaimDailyBonus, loginStreak, claimDailyBonus, isLoading } = useEconomyStore();
  const [claiming, setClaiming] = useState(false);

  const handleClaimFreeChips = async () => {
    setClaiming(true);
    try {
      const earned = await claimDailyBonus();
      if (earned > 0) {
        Alert.alert('Free Chips!', `You claimed ${earned} chips!`);
      }
    } catch {
      // silently handled
    } finally {
      setClaiming(false);
    }
  };

  return (
    <LinearGradient colors={['#0f0f1a', '#1a1a2e']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Chip Shop</Text>
              <Text style={styles.headerSub}>Stock up and play on!</Text>
            </View>
            <View style={styles.balanceBadge}>
              <LinearGradient colors={['#3D2E00', '#2A2100']} style={styles.balanceGradient}>
                <Text style={styles.balanceIcon}>🪙</Text>
                <Text style={styles.balanceValue}>{chips.toLocaleString()}</Text>
              </LinearGradient>
            </View>
          </View>

          {/* Daily Free Chips */}
          <View style={styles.freeSection}>
            <LinearGradient
              colors={canClaimDailyBonus ? ['#0D3B0F', '#1B5E20'] : ['#1A1A2E', '#16213E']}
              style={styles.freeGradient}
            >
              <View style={styles.freeLeft}>
                <Text style={styles.freeIcon}>{canClaimDailyBonus ? '🎁' : '⏳'}</Text>
                <View>
                  <Text style={styles.freeTitle}>
                    {canClaimDailyBonus ? 'Daily Free Chips!' : 'Next Bonus'}
                  </Text>
                  <Text style={styles.freeSub}>
                    {canClaimDailyBonus
                      ? `Day ${loginStreak + 1} streak — claim now!`
                      : 'Recharges in 24 hours'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={handleClaimFreeChips}
                disabled={!canClaimDailyBonus || claiming}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={canClaimDailyBonus ? ['#00E676', '#00C853'] : ['#2D2D5A', '#1E1E3A']}
                  style={styles.claimButton}
                >
                  <Text style={[styles.claimText, !canClaimDailyBonus && styles.claimTextDisabled]}>
                    {canClaimDailyBonus ? 'CLAIM' : 'CLAIMED'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </View>

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Chip Packages</Text>
            <View style={styles.secureBadge}>
              <Ionicons name="shield-checkmark-outline" size={13} color={Colors.success} />
              <Text style={styles.secureBadgeText}>Secure</Text>
            </View>
          </View>

          {/* IAP Grid */}
          <View style={styles.iapGrid}>
            {IAP_PACKS.map((pack) => {
              const isPopular = 'popular' in pack && pack.popular;
              const badge = 'badge' in pack ? pack.badge : null;

              return (
                <TouchableOpacity
                  key={pack.id}
                  onPress={() => handlePurchase(pack.id, pack.name)}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={isPopular ? ['#2A2100', '#3D2E00'] : ['#1A1A2E', '#16213E']}
                    style={[styles.iapCard, isPopular && styles.iapCardPopular]}
                  >
                    {badge && (
                      <LinearGradient
                        colors={isPopular ? ['#FFD700', '#FF9500'] : ['#404060', '#303050']}
                        style={styles.iapBadge}
                      >
                        <Text style={[styles.iapBadgeText, !isPopular && styles.iapBadgeTextSecondary]}>
                          {badge}
                        </Text>
                      </LinearGradient>
                    )}

                    <Text style={styles.iapPackIcon}>🪙</Text>
                    <Text style={[styles.iapChipCount, isPopular && styles.iapChipCountGold]}>
                      {'chips' in pack ? pack.chips : 0}
                    </Text>
                    <Text style={styles.iapChipLabel}>chips</Text>
                    <Text style={styles.iapPackName}>{pack.name}</Text>

                    <LinearGradient
                      colors={isPopular ? ['#FFD700', '#B8860B'] : ['#2D2D5A', '#1E1E3A']}
                      style={styles.iapPriceButton}
                    >
                      <Text style={[styles.iapPrice, !isPopular && styles.iapPriceDefault]}>
                        {pack.price}
                      </Text>
                    </LinearGradient>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* VIP Subscription */}
          {VIP_PACK && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>VIP Membership</Text>
              </View>

              <TouchableOpacity
                onPress={() => handlePurchase(VIP_PACK.id, VIP_PACK.name)}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={['#1A0D20', '#2D0050', '#1A0D20']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.vipCard}
                >
                  <View style={styles.vipLeft}>
                    <View style={styles.vipBadge}>
                      <LinearGradient colors={['#E040FB', '#9C27B0']} style={styles.vipBadgeGradient}>
                        <Text style={styles.vipBadgeText}>VIP</Text>
                      </LinearGradient>
                    </View>
                    <Text style={styles.vipTitle}>VIP Monthly</Text>
                    <Text style={styles.vipDesc}>50 free chips every day + exclusive perks</Text>
                    <View style={styles.vipPerks}>
                      {['50 chips/day', 'VIP badge', 'Priority matchmaking', 'Exclusive themes'].map(perk => (
                        <View key={perk} style={styles.vipPerkRow}>
                          <Ionicons name="checkmark-circle" size={14} color={Colors.premium} />
                          <Text style={styles.vipPerkText}>{perk}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                  <View style={styles.vipRight}>
                    <Text style={styles.vipEmoji}>💎</Text>
                    <LinearGradient
                      colors={['#E040FB', '#9C27B0']}
                      style={styles.vipPriceButton}
                    >
                      <Text style={styles.vipPrice}>{VIP_PACK.price}</Text>
                    </LinearGradient>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}

          {/* Disclaimer */}
          <Text style={styles.disclaimer}>
            Purchases are processed securely. Chips are virtual currency with no real-world value.
          </Text>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  headerSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  balanceBadge: { borderRadius: 20, overflow: 'hidden' },
  balanceGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  balanceIcon: { fontSize: 16 },
  balanceValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.gold,
  },

  freeSection: {
    borderRadius: 16,
    marginBottom: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  freeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  freeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  freeIcon: { fontSize: 32 },
  freeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  freeSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  claimButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  claimText: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 1,
  },
  claimTextDisabled: {
    color: Colors.textMuted,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  secureBadgeText: {
    fontSize: 12,
    color: Colors.success,
    fontWeight: '600',
  },

  iapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  iapCard: {
    width: CARD_WIDTH,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    position: 'relative',
    overflow: 'hidden',
    minHeight: 160,
  },
  iapCardPopular: {
    borderColor: Colors.goldDark,
    borderWidth: 2,
  },
  iapBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderBottomLeftRadius: 10,
    borderTopRightRadius: 14,
  },
  iapBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 0.5,
  },
  iapBadgeTextSecondary: {
    color: Colors.textSecondary,
  },
  iapPackIcon: { fontSize: 32, marginBottom: 4, marginTop: 8 },
  iapChipCount: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  iapChipCountGold: { color: Colors.gold },
  iapChipLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  iapPackName: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
    fontWeight: '600',
  },
  iapPriceButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  iapPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  iapPriceDefault: {
    color: Colors.textSecondary,
  },

  vipCard: {
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Colors.premium,
    marginBottom: 24,
    overflow: 'hidden',
  },
  vipLeft: { flex: 1 },
  vipBadge: { marginBottom: 8, alignSelf: 'flex-start' },
  vipBadgeGradient: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  vipBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1.5,
  },
  vipTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  vipDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  vipPerks: { gap: 5 },
  vipPerkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vipPerkText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  vipRight: {
    alignItems: 'center',
    gap: 12,
    marginLeft: 16,
  },
  vipEmoji: { fontSize: 40 },
  vipPriceButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  vipPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
  },

  disclaimer: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 16,
    marginBottom: 8,
  },

  bottomSpacer: { height: 16 },
});
