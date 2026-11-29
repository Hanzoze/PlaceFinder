import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons, type IoniconsIconName } from '@react-native-vector-icons/ionicons';
import { usePlaces } from '../context/PlacesContext';
import { LocationStatus } from '../services/geo';
import { cardShadow, colors } from '../theme';

type Notice = { icon: IoniconsIconName; text: string; action?: string };

const NOTICES: Record<Exclude<LocationStatus, 'ok'>, Notice> = {
  denied: {
    icon: 'location-outline',
    text: 'Brak zgody na lokalizację. Odległości liczymy od kampusu PWr.',
    action: 'Zezwól',
  },
  blocked: {
    icon: 'lock-closed-outline',
    text: 'Dostęp do lokalizacji jest zablokowany. Odległości liczymy od kampusu PWr.',
    action: 'Ustawienia',
  },
  disabled: {
    icon: 'navigate-circle-outline',
    text: 'Lokalizacja w telefonie jest wyłączona. Odległości liczymy od kampusu PWr.',
    action: Platform.OS === 'android' ? 'Włącz' : 'Sprawdź ponownie',
  },
  unavailable: {
    icon: 'alert-circle-outline',
    text: 'Nie udało się ustalić Twojej pozycji. Odległości liczymy od kampusu PWr.',
    action: 'Spróbuj ponownie',
  },
  far: {
    icon: 'airplane-outline',
    text: 'Jesteś ponad 30 km od kampusu PWr – odległości do lokali mogą być duże.',
  },
};

export default function LocationNotice() {
  const { locationStatus, refreshLocation } = usePlaces();
  const [dismissed, setDismissed] = useState<LocationStatus | null>(null);

  if (!locationStatus || locationStatus === 'ok' || dismissed === locationStatus) return null;
  const notice = NOTICES[locationStatus];

  const onAction = () => {
    if (locationStatus === 'blocked') {
      Linking.openSettings().catch(() => {});
    } else if (locationStatus === 'disabled' && Platform.OS === 'android') {
      Location.enableNetworkProviderAsync().then(() => refreshLocation(false)).catch(() => {});
    } else {
      refreshLocation();
    }
  };

  return (
    <View style={styles.box} accessibilityRole="alert">
      <Ionicons name={notice.icon} size={20} color={colors.primary} />
      <Text style={styles.text}>{notice.text}</Text>
      {notice.action && (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={styles.action}>{notice.action}</Text>
        </Pressable>
      )}
      <Pressable
        onPress={() => setDismissed(locationStatus)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Zamknij komunikat"
      >
        <Ionicons name="close" size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16,
    paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...cardShadow,
  },
  text: { flex: 1, color: colors.text, fontSize: 13 },
  action: { color: colors.primary, fontWeight: '700', fontSize: 13 },
});
