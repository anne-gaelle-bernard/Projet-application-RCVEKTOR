import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Card } from './cards';
import { useLang } from '../lib/i18n';
import { Prefs } from '../lib/storage';
import { C } from '../theme';

type Values = { pinion: string; spur: string };
const EMPTY: Values = { pinion: '', spur: '' };

const teeth = (s: string) => parseInt(s, 10);

/** Gear ratio = spur gear teeth ÷ pinion teeth (e.g. 100 ÷ 20 = 5, read "5:1"). */
export function gearRatio(v: Values) {
  const pi = teeth(v.pinion), sp = teeth(v.spur);
  return pi > 0 && sp > 0 ? sp / pi : null;
}

/** Gear ratio calculator for the garage. Values are kept on the phone for each car. */
export function RatioCalculator({ car }: { car: string }) {
  const { t, lang } = useLang();
  const [v, setV] = useState<Values>(EMPTY);
  const loaded = useRef(false);
  const key = `ratioCalc:${car}`;

  useEffect(() => {
    Prefs.get(key)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        setV({ pinion: saved.pinion ?? '', spur: saved.spur ?? '' });
      })
      .catch(() => {})
      .finally(() => { loaded.current = true; });
  }, [key]);
  useEffect(() => {
    if (loaded.current) Prefs.set(key, JSON.stringify(v)).catch(() => {});
  }, [key, v]);

  const ratio = gearRatio(v);
  // 5 → "5", 4.6 → "4,6", 4.5454 → "4,55"
  const shown = ratio === null ? '—' : `${String(Math.round(ratio * 100) / 100).replace('.', lang === 'EN' ? '.' : ',')}:1`;

  const field = (k: keyof Values, label: string) => (
    <View style={{ flex: 1 }}>
      <Text style={st.label} numberOfLines={1}>{label}</Text>
      <View style={st.input}>
        <TextInput
          value={v[k]}
          onChangeText={(text) => setV((old) => ({ ...old, [k]: text.replace(/[^0-9]/g, '') }))}
          keyboardType="number-pad"
          maxLength={3}
          placeholderTextColor={C.textMuted}
          selectionColor={C.accent}
          cursorColor={C.accent}
          accessibilityLabel={label}
          style={st.inputText}
        />
        <Text style={st.unit}>{t('dents', 'teeth', 'dientes')}</Text>
      </View>
    </View>
  );

  return (
    <Card>
      <View style={st.row}>
        <MaterialIcons name="settings" size={18} color={C.accent} />
        <Text style={st.title}>{t('Calcul du ratio', 'Gear ratio calculator', 'Cálculo de relación')}</Text>
      </View>
      <Text style={st.sub}>
        {t('Rapport de transmission de ta voiture.', 'Gear ratio of your car.', 'Relación de transmisión de tu coche.')}
      </Text>

      <View style={[st.row, st.gap]}>
        {field('spur', t('Couronne', 'Spur gear', 'Corona'))}
        <Text style={st.op}>÷</Text>
        {field('pinion', t('Pignon', 'Pinion', 'Piñón'))}
      </View>

      <View style={st.result}>
        <Text style={st.label}>{t('Rapport de transmission', 'Gear ratio', 'Relación de transmisión')}</Text>
        <Text style={st.resultValue}>{shown}</Text>
      </View>

      <Text style={[st.note, { marginTop: 14 }]}>
        {t(
          'Rapport = nombre de dents de la couronne ÷ nombre de dents du pignon. Exemple : pignon 20 dents et couronne 100 dents → 100 ÷ 20 = 5:1.',
          'Ratio = spur gear teeth ÷ pinion teeth. Example: 20-tooth pinion and 100-tooth spur → 100 ÷ 20 = 5:1.',
          'Relación = dientes de la corona ÷ dientes del piñón. Ejemplo: piñón de 20 dientes y corona de 100 → 100 ÷ 20 = 5:1.',
        )}
      </Text>
    </Card>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  gap: { gap: 10 },
  title: { color: C.text, fontSize: 16, fontWeight: '700', marginLeft: 8 },
  sub: { color: C.textSecondary, fontSize: 12, marginTop: 4, marginBottom: 14 },
  label: { color: C.textSecondary, fontSize: 11, marginBottom: 6 },
  input: {
    flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 10, paddingHorizontal: 12,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.line,
  },
  inputText: { flex: 1, minWidth: 0, color: C.text, fontSize: 15, paddingVertical: 0, height: '100%' },
  unit: { color: C.textMuted, fontSize: 12, marginLeft: 4 },
  op: { color: C.textMuted, fontSize: 18, fontWeight: '700', marginTop: 17 },
  result: {
    marginTop: 14, padding: 12, borderRadius: 10, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(227,6,19,0.5)', backgroundColor: 'rgba(227,6,19,0.10)',
  },
  resultValue: { color: C.accentBright, fontSize: 26, fontWeight: '800' },
  note: { color: C.textSecondary, fontSize: 12, lineHeight: 17 },
});
