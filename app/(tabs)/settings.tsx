import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { useSettingsStore, MusicTrack } from '../../stores/settingsStore';

const MUSIC_TRACKS: { id: MusicTrack; label: string; icon: string }[] = [
  { id: 'stadium_anthem', label: 'Stadium Anthem', icon: '🏟️' },
  { id: 'game_day', label: 'Game Day', icon: '🎵' },
  { id: 'victory_lap', label: 'Victory Lap', icon: '🏆' },
];

interface SettingRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconColor?: string;
  label: string;
  onPress?: () => void;
  children?: React.ReactNode;
  danger?: boolean;
}

function SettingRow({ icon, iconColor, label, onPress, children, danger }: SettingRowProps) {
  const content = (
    <View style={styles.settingRow}>
      <View style={[styles.settingIconBg, danger && styles.settingIconBgDanger]}>
        <Ionicons name={icon} size={18} color={iconColor ?? (danger ? Colors.error : Colors.gold)} />
      </View>
      <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>{label}</Text>
      <View style={styles.settingRight}>
        {children ?? (
          <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={styles.sectionHeader}>{title}</Text>
  );
}

export default function SettingsScreen() {
  const { profile, signOut, isLoading } = useAuthStore();
  const {
    musicEnabled,
    sfxEnabled,
    selectedTrack,
    volume,
    toggleMusic,
    toggleSfx,
    setTrack,
    setVolume,
  } = useSettingsStore();

  const username = profile?.username ?? '---';
  const email = profile?.email ?? '---';
  const initials = username.slice(0, 2).toUpperCase();

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'Sign out failed.');
            }
          },
        },
      ]
    );
  };

  const handleChangeEmail = () => {
    Alert.alert('Change Email', 'Email change flow coming soon.');
  };

  const handleChangePassword = () => {
    Alert.alert('Change Password', 'Password change flow coming soon.');
  };

  return (
    <LinearGradient colors={['#0f0f1a', '#1a1a2e']} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Header */}
          <Text style={styles.pageTitle}>Settings</Text>

          {/* Profile Section */}
          <SectionHeader title="PROFILE" />
          <View style={styles.card}>
            <View style={styles.profileSection}>
              <LinearGradient
                colors={['#FFD700', '#B8860B']}
                style={styles.avatarCircle}
              >
                <Text style={styles.avatarInitials}>{initials}</Text>
              </LinearGradient>
              <View style={styles.profileInfo}>
                <Text style={styles.profileUsername}>{username}</Text>
                <Text style={styles.profileEmail}>{email}</Text>
              </View>
            </View>
          </View>

          {/* Sound Section */}
          <SectionHeader title="SOUND" />
          <View style={styles.card}>
            <SettingRow
              icon="musical-notes-outline"
              label="Music"
              iconColor={Colors.info}
            >
              <Switch
                value={musicEnabled}
                onValueChange={toggleMusic}
                thumbColor={musicEnabled ? Colors.gold : Colors.textMuted}
                trackColor={{ false: Colors.surfaceElevated, true: Colors.goldDark }}
              />
            </SettingRow>

            <View style={styles.divider} />

            <SettingRow
              icon="volume-high-outline"
              label="Sound Effects"
              iconColor={Colors.success}
            >
              <Switch
                value={sfxEnabled}
                onValueChange={toggleSfx}
                thumbColor={sfxEnabled ? Colors.gold : Colors.textMuted}
                trackColor={{ false: Colors.surfaceElevated, true: Colors.goldDark }}
              />
            </SettingRow>

            <View style={styles.divider} />

            {/* Volume Slider */}
            <View style={styles.settingRow}>
              <View style={styles.settingIconBg}>
                <Ionicons name="options-outline" size={18} color={Colors.warning} />
              </View>
              <Text style={styles.settingLabel}>Volume</Text>
              <View style={styles.sliderWrapper}>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={1}
                  value={volume}
                  onValueChange={setVolume}
                  minimumTrackTintColor={Colors.gold}
                  maximumTrackTintColor={Colors.surfaceElevated}
                  thumbTintColor={Colors.gold}
                />
                <Text style={styles.volumeLabel}>{Math.round(volume * 100)}%</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Track Picker */}
            <View style={styles.trackPickerSection}>
              <View style={[styles.settingRow, { marginBottom: 10 }]}>
                <View style={styles.settingIconBg}>
                  <Ionicons name="disc-outline" size={18} color={Colors.premium} />
                </View>
                <Text style={styles.settingLabel}>Music Track</Text>
              </View>
              <View style={styles.trackList}>
                {MUSIC_TRACKS.map(track => (
                  <TouchableOpacity
                    key={track.id}
                    onPress={() => setTrack(track.id)}
                    activeOpacity={0.8}
                    style={[
                      styles.trackOption,
                      selectedTrack === track.id && styles.trackOptionActive,
                    ]}
                  >
                    <Text style={styles.trackIcon}>{track.icon}</Text>
                    <Text style={[
                      styles.trackLabel,
                      selectedTrack === track.id && styles.trackLabelActive,
                    ]}>
                      {track.label}
                    </Text>
                    {selectedTrack === track.id && (
                      <Ionicons name="checkmark-circle" size={18} color={Colors.gold} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Account Section */}
          <SectionHeader title="ACCOUNT" />
          <View style={styles.card}>
            <SettingRow
              icon="mail-outline"
              label="Change Email"
              iconColor={Colors.info}
              onPress={handleChangeEmail}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="lock-closed-outline"
              label="Change Password"
              iconColor={Colors.warning}
              onPress={handleChangePassword}
            />
          </View>

          {/* Legal Section */}
          <SectionHeader title="LEGAL" />
          <View style={styles.card}>
            <SettingRow
              icon="document-text-outline"
              label="Privacy Policy"
              iconColor={Colors.textSecondary}
              onPress={() => Linking.openURL('https://example.com/privacy')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="shield-outline"
              label="Terms of Service"
              iconColor={Colors.textSecondary}
              onPress={() => Linking.openURL('https://example.com/terms')}
            />
          </View>

          {/* Sign Out */}
          <TouchableOpacity
            onPress={handleSignOut}
            disabled={isLoading}
            activeOpacity={0.85}
            style={styles.signOutButton}
          >
            <LinearGradient
              colors={['#4A0000', '#7F0000']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.signOutGradient}
            >
              <Ionicons name="log-out-outline" size={20} color={Colors.error} />
              <Text style={styles.signOutText}>Sign Out</Text>
            </LinearGradient>
          </TouchableOpacity>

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

  pageTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginBottom: 20,
  },

  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 4,
    paddingHorizontal: 4,
  },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    overflow: 'hidden',
  },

  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 1,
  },
  profileInfo: { flex: 1 },
  profileUsername: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 3,
  },
  profileEmail: {
    fontSize: 13,
    color: Colors.textSecondary,
  },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  settingIconBg: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconBgDanger: {
    backgroundColor: 'rgba(255,82,82,0.1)',
  },
  settingLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  settingLabelDanger: {
    color: Colors.error,
  },
  settingRight: {
    minWidth: 32,
    alignItems: 'flex-end',
  },

  divider: {
    height: 1,
    backgroundColor: Colors.cardBorder,
    marginHorizontal: 16,
  },

  sliderWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slider: {
    flex: 1,
    height: 32,
  },
  volumeLabel: {
    fontSize: 13,
    color: Colors.gold,
    fontWeight: '700',
    minWidth: 38,
    textAlign: 'right',
  },

  trackPickerSection: {
    paddingBottom: 8,
  },
  trackList: {
    paddingHorizontal: 16,
    gap: 6,
    paddingBottom: 6,
  },
  trackOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    gap: 10,
  },
  trackOptionActive: {
    backgroundColor: 'rgba(255,215,0,0.1)',
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  trackIcon: { fontSize: 16 },
  trackLabel: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  trackLabelActive: {
    color: Colors.gold,
    fontWeight: '700',
  },

  signOutButton: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.errorDark,
  },
  signOutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    gap: 10,
    borderRadius: 14,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.error,
  },

  bottomSpacer: { height: 24 },
});
