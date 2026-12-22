import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from './ui';
import { useToast } from './Toast';
import { useLang } from '../lib/i18n';
import { addMyEvent, EventKind } from '../lib/events';
import { MONTH_NAMES } from '../lib/races';
import { C } from '../theme';

/** "9h30", "9:30", "930", "09.30" → [9, 30]; null if it is not a time of day. */
function parseTime(s: string): [number, number] | null {
  const m = /^\s*(\d{1,2})\s*(?:[:hH.]\s*(\d{0,2}))?\s*$/.exec(s) ?? /^\s*(\d{1,2})(\d{2})\s*$/.exec(s);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2] || 0);
  return h < 24 && min < 60 ? [h, min] : null;
}

/** Adds a race, a practice session or another event to the driver's calendar, on the chosen day. */
export function AddEventSheet(p: { visible: boolean; day: Date; onClose: () => void }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<EventKind>('practice');
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [place, setPlace] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (p.visible) { setName(''); setTime(''); setPlace(''); setError(null); }
  }, [p.visible]);

  const kinds: { key: EventKind; label: string; icon: 'flag' | 'timer' | 'event' }[] = [
    { key: 'practice', label: t('Séance', 'Practice', 'Entrenamiento'), icon: 'timer' },
    { key: 'race', label: t('Course', 'Race', 'Carrera'), icon: 'flag' },
    { key: 'event', label: t('Événement', 'Event', 'Evento'), icon: 'event' },
  ];
  const defaultName = kind === 'practice'
    ? t('Séance de roulage', 'Practice session', 'Sesión de entrenamiento')
    : kind === 'race' ? t('Course', 'Race', 'Carrera') : t('Événement', 'Event', 'Evento');

  const d = p.day;
  const dayLabel = lang === 'EN'
    ? `${MONTH_NAMES.EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
    : `${d.getDate()} ${MONTH_NAMES[lang][d.getMonth()].toLowerCase()} ${d.getFullYear()}`;

  async function save() {
    const hm = time.trim() ? parseTime(time) : [9, 0] as [number, number];
    if (!hm) { setError(t('Heure invalide, par exemple 09:30', 'Invalid time, e.g. 09:30', 'Hora no válida, por ejemplo 09:30')); return; }
    const date = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hm[0], hm[1]);
    setSaving(true);
    try {
      await addMyEvent({ kind, name: name.trim() || defaultName, date: date.getTime(), place: place.trim() || null });
      toast(t('Ajouté au calendrier', 'Added to the calendar', 'Añadido al calendario'));
      p.onClose();
    } catch {
      setError(t("Échec de l'enregistrement", 'Could not save', 'No se pudo guardar'));
    } finally {
      setSaving(false);
    }
  }

  const field = (label: string, value: string, onChange: (v: string) => void, placeholder: string, opts: { numeric?: boolean } = {}) => (
    <View style={{ marginTop: 12 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(v) => { onChange(v); setError(null); }}
        placeholder={placeholder}
        placeholderTextColor={C.textMuted}
        selectionColor={C.accent}
        cursorColor={C.accent}
        keyboardType={opts.numeric ? 'numbers-and-punctuation' : 'default'}
        accessibilityLabel={label}
        style={st.input}
      />
    </View>
  );

  return (
    <Modal visible={p.visible} animationType="slide" transparent onRequestClose={p.onClose} statusBarTranslucent>
      <Pressable style={st.backdrop} onPress={p.onClose} accessibilityLabel={t('Fermer', 'Close', 'Cerrar')} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.wrap} pointerEvents="box-none">
        <View style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{t('Ajouter au calendrier', 'Add to the calendar', 'Añadir al calendario')}</Text>
              <Text style={{ color: C.textSecondary, fontSize: 12, marginTop: 2 }}>{dayLabel}</Text>
            </View>
            <Pressable onPress={p.onClose} hitSlop={10} style={st.close} accessibilityRole="button" accessibilityLabel={t('Fermer', 'Close', 'Cerrar')}>
              <MaterialIcons name="close" size={20} color={C.text} />
            </Pressable>
          </View>

          <View style={[st.row, { gap: 8, marginTop: 16 }]}>
            {kinds.map((k) => {
              const on = k.key === kind;
              return (
                <Pressable key={k.key} onPress={() => setKind(k.key)} style={[st.kind, on && st.kindOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                  <MaterialIcons name={k.icon} size={16} color={on ? C.onAccent : C.textSecondary} />
                  <Text style={{ color: on ? C.onAccent : C.text, fontSize: 12, fontWeight: '700', marginTop: 3 }}>{k.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {field(t('Nom', 'Name', 'Nombre'), name, setName, defaultName)}
          <View style={[st.row, { gap: 10, alignItems: 'flex-start' }]}>
            <View style={{ width: 110 }}>{field(t('Heure', 'Time', 'Hora'), time, setTime, '09:00', { numeric: true })}</View>
            <View style={{ flex: 1 }}>{field(t('Lieu', 'Place', 'Lugar'), place, setPlace, t('Circuit, ville…', 'Track, town…', 'Circuito, ciudad…'))}</View>
          </View>

          {!!error && <Text style={{ color: C.accentBright, fontSize: 12, marginTop: 10 }}>{error}</Text>}
          <View style={{ marginTop: 18 }}>
            <PrimaryButton label={t('Ajouter', 'Add', 'Añadir')} icon="add" loading={saving} onPress={save} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20,
    borderWidth: 1, borderColor: C.line,
  },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surfaceHi },
  kind: { flex: 1, height: 58, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  kindOn: { backgroundColor: C.accent, borderColor: C.accent },
  label: { color: C.textSecondary, fontSize: 11, marginBottom: 6 },
  input: {
    height: 44, borderRadius: 10, paddingHorizontal: 12, color: C.text, fontSize: 15,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.line,
  },
});
