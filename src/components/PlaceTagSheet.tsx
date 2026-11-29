import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { setMyPlaceTags } from '../services/userTags';
import { colors } from '../theme';
import { firestoreErrorMessage } from '../utils/errors';
import { peopleLabel, TAG_LABELS, USER_TAG_THRESHOLD } from '../utils/tags';

type Props = {
  visible: boolean;
  placeId: string;
  mine: string[];
  counts: Record<string, number>;
  onClose: () => void;
};

export default function PlaceTagSheet({ visible, placeId, mine, counts, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {visible && <SheetBody placeId={placeId} mine={mine} counts={counts} onClose={onClose} />}
    </Modal>
  );
}

function SheetBody({ placeId, mine, counts, onClose }: Omit<Props, 'visible'>) {
  const [selected, setSelected] = useState<string[]>(mine);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = selected.length !== mine.length || selected.some(t => !mine.includes(t));

  const toggle = (tag: string) =>
    setSelected(s => (s.includes(tag) ? s.filter(t => t !== tag) : [...s, tag]));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await setMyPlaceTags(placeId, selected);
      onClose();
    } catch (e) {
      setError(firestoreErrorMessage(e, {}, 'Nie udało się zapisać tagów. Spróbuj ponownie.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Zamknij" />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Dodaj tagi</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Zamknij">
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </Pressable>
        </View>
        <Text style={styles.hint}>
          Zaznacz, co pasuje do tego miejsca. Tag pojawi się, gdy potwierdzi go co najmniej {peopleLabel(USER_TAG_THRESHOLD)}.
        </Text>

        <ScrollView contentContainerStyle={styles.tags}>
          {Object.entries(TAG_LABELS).map(([tag, label]) => {
            const on = selected.includes(tag);
            const others = (counts[tag] ?? 0) - (mine.includes(tag) ? 1 : 0);
            const total = others + (on ? 1 : 0);
            return (
              <Pressable
                key={tag}
                style={[styles.tag, on && styles.tagOn]}
                onPress={() => toggle(tag)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${label}, ${peopleLabel(total)}`}
              >
                {on && <Ionicons name="checkmark" size={14} color="#fff" />}
                <Text style={[styles.tagText, on && styles.tagTextOn]}>{label}</Text>
                {total > 0 && (
                  <View style={styles.countRow}>
                    <Ionicons name="people" size={12} color={on ? '#fff' : colors.textFaint} />
                    <Text style={[styles.tagCount, on && styles.tagTextOn]}>{total}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        {error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.footer}>
          <Pressable style={[styles.button, styles.secondary]} onPress={onClose} disabled={saving}>
            <Text style={styles.secondaryText}>Anuluj</Text>
          </Pressable>
          <Pressable
            style={[styles.button, (!changed || saving) && styles.muted]}
            onPress={save}
            disabled={!changed || saving}
          >
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Zapisz</Text>}
          </Pressable>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,30,60,0.35)' },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 16, paddingBottom: 32, maxHeight: '80%',
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  hint: { color: colors.textMuted, fontSize: 13, marginTop: 2, marginBottom: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12,
    borderRadius: 18, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.input,
  },
  tagOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tagText: { color: colors.text, fontSize: 14, fontWeight: '500' },
  tagTextOn: { color: '#fff' },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  tagCount: { color: colors.textFaint, fontSize: 12 },
  error: { color: colors.closed, fontSize: 13, marginTop: 8 },
  footer: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: {
    flex: 2, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '700' },
  secondary: { flex: 1, backgroundColor: colors.primarySoft },
  secondaryText: { color: colors.primary, fontWeight: '600' },
  muted: { opacity: 0.4 },
});
