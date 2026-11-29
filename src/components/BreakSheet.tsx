import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { colors } from '../theme';
import { BREAK_OPTIONS, MIN_STAY_MINUTES, returnTime } from '../utils/breakMode';

type Props = {
  visible: boolean;
  selected: number | null;
  onSelect: (minutes: number | null) => void;
  onClose: () => void;
};

export default function BreakSheet({ visible, selected, onSelect, onClose }: Props) {
  const pick = (minutes: number | null) => {
    onSelect(minutes);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Zamknij" />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Między zajęciami</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Zamknij">
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </Pressable>
        </View>
        <Text style={styles.hint}>
          Ile masz przerwy? Pokażemy otwarte lokale, do których zdążysz dojść, posiedzieć co najmniej {MIN_STAY_MINUTES} min i wrócić.
        </Text>

        <View style={styles.options}>
          {BREAK_OPTIONS.map(m => {
            const on = selected === m;
            return (
              <Pressable
                key={m}
                style={[styles.option, on && styles.optionOn]}
                onPress={() => pick(m)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.optionValue, on && styles.optionTextOn]}>{m} min</Text>
                <Text style={[styles.optionSub, on && styles.optionTextOn]}>powrót {returnTime(m)}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={[styles.off, selected == null && styles.muted]}
          onPress={() => pick(null)}
          disabled={selected == null}
        >
          <Text style={styles.offText}>Wyłącz tryb</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,30,60,0.35)' },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 16, paddingBottom: 32,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  hint: { color: colors.textMuted, fontSize: 13, marginTop: 2, marginBottom: 14 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexGrow: 1, flexBasis: '30%', alignItems: 'center', paddingVertical: 12, borderRadius: 14,
    backgroundColor: colors.input, borderWidth: 1, borderColor: colors.input,
  },
  optionOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionValue: { color: colors.text, fontSize: 16, fontWeight: '700' },
  optionSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  optionTextOn: { color: '#fff' },
  off: { marginTop: 14, paddingVertical: 14, borderRadius: 12, alignItems: 'center', backgroundColor: colors.primarySoft },
  offText: { color: colors.primary, fontWeight: '600' },
  muted: { opacity: 0.4 },
});
