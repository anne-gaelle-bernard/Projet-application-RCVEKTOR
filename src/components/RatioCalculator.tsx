import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Card } from './cards';
import { useLang } from '../lib/i18n';
import { Prefs } from '../lib/storage';
import { C } from '../theme';

type Values = { pinion: string; spur: string; internal: string; wheel: string };
const EMPTY: Values = { pinion: '', spur: '', internal: '', wheel: '' };

const num = (s: string) => parseFloat(s.replace(',', '.'));

/** Spur ÷ pinion, final drive ratio (× internal ratio) and distance per motor turn (π × wheel ÷ FDR). */
export function gearing(v: Values) {
  const pi = num(v.pinion), sp = num(v.spur), inner = num(v.internal), wheel = num(v.wheel);
  const spurPin = pi > 0 && sp > 0 ? sp / pi : null;
  const fdr = spurPin !== null && inner > 0 ? spurPin * inner : null;
  const perTurn = fdr !== null && wheel > 0 ? (Math.PI * wheel) / fdr : null;
  return { spurPin, fdr, perTurn };
}

/** Final drive ratio calculator for the garage. Values are kept on the phone for each car. */
export function RatioCalculator({ car }: { car: string }) {
  const { t, lang } = useLang();
  const [v, setV] = useState<Values>(EMPTY);
  const loaded = useRef(false);
  const key = `ratioCalc:${car}`;

  useEffect(() => {
    Prefs.get(key)
      .then((raw) => { if (raw) setV({ ...EMPTY, ...JSON.parse(raw) }); })
      .catch(() => {})
      .finally(() => { loaded.current = true; });
  }, [key]);
  useEffect(() => {
    if (loaded.current) Prefs.set(key, JSON.stringify(v)).catch(() => {});
  }, [key, v]);

  const g = gearing(v);
  const f = (x: number | null, d = 2) => (x === null ? '—' : x.toFixed(d).replace('.', lang === 'EN' ? '.' : ','));
  const field = (k: keyof Values, label: string, unit: string, placeholder = '') => (
    <View style={{ flex: 1 }}>
      <Text style={st.label} numberOfLines={1}>{label}</Text>
      <View style={st.input}>
        <TextInput
          value={v[k]}
          onChangeText={(text) => setV((old) => ({ ...old, [k]: text }))}
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor={C.textMuted}
          selectionColor={C.accent}
          cursorColor={C.accent}
          accessibilityLabel={label}
          style={st.inputText}
        />
        {!!unit && <Text style={st.unit}>{unit}</Text>}
      </View>
    </View>
  );
  const result = (label: string, value: string, main?: boolean) => (
    <View style={[st.result, main && st.resultMain]}>
      <Text style={st.label} numberOfLines={2}>{label}</Text>
      <Text style={[st.resultValue, main && { color: C.accentBright }]}>{value}</Text>
    </View>
  );

  return (
    <Card>
      <View style={st.row}>
        <MaterialIcons name="settings" size={18} color={C.accent} />
        <Text style={st.title}>{t('Calcul du ratio', 'Gear ratio calculator', 'Cálculo de relación')}</Text>
      </View>
      <Text style={st.sub}>
        {t('Rapport de transmission final (FDR) de ta voiture.', 'Final drive ratio (FDR) of your car.', 'Relación final de transmisión (FDR) de tu coche.')}
      </Text>

      <View style={[st.row, st.gap]}>
        {field('pinion', t('Pignon', 'Pinion', 'Piñón'), 'T')}
        {field('spur', t('Couronne', 'Spur gear', 'Corona'), 'T')}
      </View>
      <View style={[st.row, st.gap, { marginTop: 10 }]}>
        {field('internal', t('Ratio interne', 'Internal ratio', 'Relación interna'), '', t('voir notice', 'see manual', 'ver manual'))}
        {field('wheel', t('Diamètre roue', 'Wheel diameter', 'Diámetro rueda'), 'mm')}
      </View>

      <View style={[st.row, st.gap, { marginTop: 14, alignItems: 'stretch' }]}>
        {result(t('Couronne ÷ pignon', 'Spur ÷ pinion', 'Corona ÷ piñón'), f(g.spurPin))}
        {result(t('Ratio final (FDR)', 'Final drive (FDR)', 'Relación final'), f(g.fdr), true)}
        {result(t('Distance / tour moteur', 'Distance / motor turn', 'Distancia / vuelta motor'), g.perTurn === null ? '—' : `${f(g.perTurn, 1)} mm`)}
      </View>

      <Text style={[st.note, { marginTop: 14 }]}>
        {t(
          'Ratio final = (couronne ÷ pignon) × ratio interne (différentiel / boîte, voir la notice) : le nombre de tours moteur pour un tour de roue. Distance par tour moteur = (π × diamètre roue) ÷ ratio final, à titre indicatif.',
          'Final drive ratio = (spur ÷ pinion) × internal ratio (diff / gearbox, see the manual): motor turns for one wheel turn. Distance per motor turn = (π × wheel diameter) ÷ final ratio, as a guide.',
          'Relación final = (corona ÷ piñón) × relación interna (diferencial / caja, ver el manual): vueltas de motor por vuelta de rueda. Distancia por vuelta de motor = (π × diámetro rueda) ÷ relación final, orientativa.',
        )}
      </Text>
      <Text style={[st.note, { marginTop: 8 }]}>
        <Text style={st.strong}>{t('Ratio élevé (tirer court) : ', 'High ratio (short gearing): ', 'Relación alta (desarrollo corto): ')}</Text>
        {t("plus de couple et d'accélération, moins de vitesse de pointe, moteur moins chaud.", 'more torque and acceleration, less top speed, cooler motor.', 'más par y aceleración, menos velocidad punta, motor menos caliente.')}
      </Text>
      <Text style={[st.note, { marginTop: 6 }]}>
        <Text style={st.strong}>{t('Ratio faible (tirer long) : ', 'Low ratio (long gearing): ', 'Relación baja (desarrollo largo): ')}</Text>
        {t('plus de vitesse de pointe, mais plus de chauffe et de consommation si le moteur force.', 'more top speed, but more heat and power draw if the motor struggles.', 'más velocidad punta, pero más calor y consumo si el motor fuerza.')}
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
  result: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: C.surfaceHi, borderWidth: 1, borderColor: C.line },
  resultMain: { borderColor: 'rgba(227,6,19,0.5)', backgroundColor: 'rgba(227,6,19,0.10)' },
  resultValue: { color: C.text, fontSize: 18, fontWeight: '800', marginTop: 'auto' },
  note: { color: C.textSecondary, fontSize: 12, lineHeight: 17 },
  strong: { color: C.text, fontWeight: '700' },
});
