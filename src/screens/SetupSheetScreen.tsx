// Setup sheet to fill in, section by section, like the paper sheet in the car box.
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, KeyboardTypeOptions, Modal, Platform, Pressable, ScrollView, Share,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/ui';
import { useToast } from '../components/Toast';
import { Lang, pick, useLang } from '../lib/i18n';
import { loadSetup, saveSetup, SetupValues } from '../lib/setupSheet';
import { C } from '../theme';

// ---- Sheet definition --------------------------------------------------------
type Label = string | [fr: string, en: string, es: string];
type Field =
  | { kind: 'text'; k: string; l: Label; unit?: string; num?: boolean; half?: boolean; multiline?: boolean }
  | { kind: 'choice'; k: string; l: Label; opts: [key: string, label: Label][]; ends?: [Label, Label] };
type Section = { title: Label; icon: React.ComponentProps<typeof MaterialIcons>['name']; fields: Field[] };

const txt = (k: string, l: Label, extra: Partial<Extract<Field, { kind: 'text' }>> = {}): Field => ({ kind: 'text', k, l, ...extra });
const num = (k: string, l: Label, unit?: string): Field => ({ kind: 'text', k, l, unit, num: true, half: true });
const choice = (k: string, l: Label, opts: [string, Label][], ends?: [Label, Label]): Field => ({ kind: 'choice', k, l, opts, ends });
const YES_NO: [string, Label][] = [['yes', ['Oui', 'Yes', 'Sí']], ['no', ['Non', 'No', 'No']]];
const FLOAT_STD: [string, Label][] = [['floating', ['Flottant', 'Floating', 'Flotante']], ['standard', 'Standard']];

const SECTIONS: Section[] = [
  {
    title: ['Course', 'Race', 'Carrera'], icon: 'flag',
    fields: [
      txt('race', ['Course', 'Race', 'Carrera']),
      txt('track', ['Piste', 'Track', 'Pista']),
      txt('name', ['Nom', 'Name', 'Nombre'], { half: true }),
      txt('city', ['Ville / pays', 'City / country', 'Ciudad / país'], { half: true }),
      txt('contact', 'Contact', { half: true }),
      txt('date', 'Date', { half: true }),
      num('qualif', ['Position qualif.', 'Qualifying position', 'Posición clasif.']),
      num('bestLap', ['Meilleur tour', 'Best lap time', 'Mejor vuelta'], 's'),
      num('finalPos', ['Position finale', 'Final position', 'Posición final']),
      num('raceLength', ['Durée de course', 'Race length', 'Duración'], 'min'),
    ],
  },
  {
    title: ['Piste', 'Track', 'Pista'], icon: 'terrain',
    fields: [
      choice('surface', ['Revêtement', 'Track surface', 'Superficie'], [['carpet', ['Moquette', 'Carpet', 'Moqueta']], ['asphalt', ['Asphalte', 'Asphalt', 'Asfalto']]]),
      choice('layout', ['Tracé', 'Track layout', 'Trazado'], [['technical', ['Technique', 'Technical', 'Técnico']], ['mixed', ['Mixte', 'Mixed', 'Mixto']], ['fast', ['Rapide', 'Fast', 'Rápido']]]),
      choice('traction', 'Traction', [['low', ['Faible', 'Low', 'Baja']], ['medium', ['Moyenne', 'Medium', 'Media']], ['high', ['Forte', 'High', 'Alta']]]),
    ],
  },
  {
    title: ['Amortisseur central', 'Center shock absorber', 'Amortiguador central'], icon: 'compress',
    fields: [
      txt('csType', ['Type', 'Shock type', 'Tipo'], { half: true }),
      txt('csSpring', ['Ressort', 'Spring', 'Muelle'], { half: true }),
      num('csOil', ['Huile', 'Oil', 'Aceite'], 'cSt'),
      num('csRebound', ['Rebond', 'Rebound', 'Rebote'], '%'),
      choice('csPiston', 'Piston', [['3', ['3 trous', '3 holes', '3 agujeros']], ['4', ['4 trous', '4 holes', '4 agujeros']]]),
      choice('csHoles', ['Diamètre des trous', 'Piston holes diameter', 'Diámetro de agujeros'], [['1.1', '1.1 mm'], ['1.2', '1.2 mm'], ['1.3', '1.3 mm'], ['custom', ['Perso', 'Custom', 'Otro']]]),
      choice('csFoam', ['Insert mousse', 'Foam insert', 'Inserto de espuma'], YES_NO),
    ],
  },
  {
    title: ['Barre anti-roulis', 'Anti-roll bar', 'Barra estabilizadora'], icon: 'linear-scale',
    fields: [
      num('arbThickness', ['Épaisseur', 'Thickness', 'Grosor'], 'mm'),
      num('sideTubesOil', ['Huile tubes latéraux', 'Side tubes oil', 'Aceite tubos laterales'], 'cSt'),
      num('sideShockOil', ['Huile amorto latéral', 'Side shock oil', 'Aceite amort. lateral'], 'cSt'),
    ],
  },
  {
    title: ['Pneus', 'Tires', 'Neumáticos'], icon: 'trip-origin',
    fields: [
      txt('tiresF', ['Pneus avant', 'Front tires', 'Neumáticos del.'], { half: true }),
      txt('tiresR', ['Pneus arrière', 'Rear tires', 'Neumáticos tras.'], { half: true }),
      txt('additiveF', ['Additif avant', 'Front additive', 'Aditivo del.'], { half: true }),
      txt('additiveR', ['Additif arrière', 'Rear additive', 'Aditivo tras.'], { half: true }),
      txt('addTimingF', ['Temps additif AV', 'Additive timing F', 'Tiempo aditivo D'], { half: true }),
      txt('addTimingR', ['Temps additif AR', 'Additive timing R', 'Tiempo aditivo T'], { half: true }),
      txt('treatedArea', ['Zone traitée (AVG / AVD / ARG / ARD)', 'Treated area (FL / FR / RL / RR)', 'Zona tratada (DI / DD / TI / TD)']),
    ],
  },
  {
    title: ['Différentiel', 'Diff setting', 'Diferencial'], icon: 'tune',
    fields: [
      choice('diff', ['Réglage', 'Setting', 'Ajuste'], [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']],
        [['Souple', 'Loose', 'Suelto'], ['Dur', 'Tight', 'Duro']]),
    ],
  },
  {
    title: ['Transmission', 'Gearing', 'Transmisión'], icon: 'settings',
    fields: [
      num('pinion', ['Pignon', 'Pinion', 'Piñón'], 'T'),
      num('spur', ['Couronne', 'Spur gear', 'Corona'], 'T'),
      num('fdr', ['Rapport final', 'Final drive ratio', 'Relación final']),
    ],
  },
  {
    title: ['Électronique', 'Electronics', 'Electrónica'], icon: 'bolt',
    fields: [
      txt('motor', ['Moteur', 'Motor', 'Motor']),
      txt('speedo', ['Variateur', 'Speedo', 'Variador']),
      txt('batteries', ['Batteries', 'Batteries', 'Baterías']),
      txt('body', ['Carrosserie', 'Body', 'Carrocería']),
    ],
  },
  {
    title: ['Châssis — vue de côté', 'Chassis — side view', 'Chasis — vista lateral'], icon: 'straighten',
    fields: [
      choice('servoArm', ['Bras de servo', 'Servo arm', 'Brazo de servo'], FLOAT_STD),
      choice('servoMount', ['Support de servo', 'Servo mounting', 'Soporte de servo'], FLOAT_STD),
      num('servoLinkShim', ['Cale biellette servo', 'Servo link shim', 'Suplemento bieleta servo'], 'mm'),
      num('bumpSteerShim', ['Cale bump steer', 'Bump steer shim', 'Suplemento bump steer'], 'mm'),
      num('shockLength', ['Longueur amorto', 'Shock length', 'Longitud amort.'], 'mm'),
      num('shockPreload', ['Précharge amorto', 'Shock preload', 'Precarga amort.'], 'mm'),
      num('droopF', ['Débattement AV', 'Front droop', 'Caída del.'], 'mm'),
      num('droopR', ['Débattement AR', 'Rear droop', 'Caída tras.'], 'mm'),
      num('rideHeightF', ['Garde au sol AV', 'Front ride height', 'Altura del.'], 'mm'),
      num('rideHeightMid', ['Garde au sol milieu', 'Mid ride height', 'Altura central'], 'mm'),
      num('rideHeightR', ['Garde au sol AR', 'Rear ride height', 'Altura tras.'], 'mm'),
      choice('wingPosSide', ['Position aileron (côté)', 'Wing position (side)', 'Posición alerón (lateral)'], [['1', '1'], ['2', '2'], ['3', '3']]),
    ],
  },
  {
    title: ['Suspension avant', 'Front suspension', 'Suspensión delantera'], icon: 'swap-vert',
    fields: [
      num('upperArmShim', ['Cale bras sup.', 'Upper arm shim', 'Supl. brazo sup.'], 'mm'),
      num('lowerArmShim', ['Cale bras inf.', 'Lower arm shim', 'Supl. brazo inf.'], 'mm'),
      num('shim1', ['Cale 1', 'Shim 1', 'Suplemento 1'], 'mm'),
      num('shim2', ['Cale 2', 'Shim 2', 'Suplemento 2'], 'mm'),
      num('shim3', ['Cale 3', 'Shim 3', 'Suplemento 3'], 'mm'),
      num('lube', ['Graisse', 'Lube', 'Grasa'], 'cSt'),
      txt('frontSpring', ['Ressort', 'Spring', 'Muelle'], { half: true }),
      txt('sideSpring', ['Ressort latéral', 'Side spring', 'Muelle lateral'], { half: true }),
      num('wingShim', ['Cale aileron', 'Wing shim', 'Supl. alerón'], 'mm'),
      choice('rideHeightPos', ['Position garde au sol', 'Ride height position', 'Posición de altura'],
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((n) => [n, n] as [string, Label])),
    ],
  },
  {
    title: ['Chasse et carrossage', 'Caster & camber', 'Avance y caída'], icon: 'architecture',
    fields: [
      choice('caster', ['Chasse', 'Caster', 'Avance'], [['3', '3°'], ['6', '6°'], ['9', '9°'], ['12', '12°']]),
      choice('camber', ['Carrossage', 'Camber', 'Caída'], [['1.0', '1.0°'], ['1.5', '1.5°'], ['2.0', '2.0°'], ['2.5', '2.5°']]),
    ],
  },
  {
    title: ['Châssis — vue de dessus', 'Chassis — top view', 'Chasis — vista superior'], icon: 'grid-view',
    fields: [
      num('toeOut', ['Pincement (ouverture)', 'Toe out', 'Convergencia (apertura)'], '°'),
      num('steeringAngle', ['Angle de braquage', 'Steering angle', 'Ángulo de giro'], '°'),
      choice('chassis', ['Châssis', 'Chassis', 'Chasis'], [['gr25', 'Graphite 2.5 mm'], ['gr20', 'Graphite 2.0 mm'], ['alu', 'Alu'], ['aluflex', 'Alu flex']]),
      choice('podLink', ['Biellette de pod (G / D)', 'Pod link (L / R)', 'Bieleta del pod (I / D)'], [['outer', ['Extérieur', 'Outer', 'Exterior']], ['inner', ['Intérieur', 'Inner', 'Interior']]]),
      choice('battery', ['Position batterie', 'Battery position', 'Posición batería'], [['inline', ['En ligne', 'Inline', 'En línea']], ['cross', ['En travers', 'Cross chassis', 'Transversal']]]),
      choice('armBrace', ['Renfort de bras', 'Arm brace', 'Refuerzo de brazo'], YES_NO),
      choice('ackermann', ['Position Ackermann', 'Ackermann position', 'Posición Ackermann'], [['1', '1'], ['2', '2'], ['3', '3']]),
      choice('frontSpoiler', ['Becquet avant', 'Front spoiler', 'Alerón delantero'], [['low', ['Faible appui', 'Low downforce', 'Baja carga']], ['high', ['Fort appui', 'High downforce', 'Alta carga']]]),
      num('frontWidthShim', ['Cale largeur AV', 'Front width shim', 'Supl. ancho del.'], 'mm'),
      num('rearWidthShim', ['Cale largeur AR', 'Rear width shim', 'Supl. ancho tras.'], 'mm'),
      choice('rearWing', ['Aileron arrière', 'Rear wing', 'Alerón trasero'], [['standard', 'Standard'], ['other', ['Autre', 'Other', 'Otro']]]),
      choice('rearWingPos', ['Position aileron arrière', 'Rear wing position', 'Posición alerón trasero'],
        ['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => [n, n] as [string, Label])),
    ],
  },
  {
    title: ['Commentaires', 'Comments', 'Comentarios'], icon: 'notes',
    fields: [txt('comments', ['Notes libres', 'Free notes', 'Notas libres'], { multiline: true })],
  },
];

const say = (lang: Lang, l: Label) => (typeof l === 'string' ? l : pick(lang, ...l));
const ratio = (v: SetupValues) => {
  const p = parseFloat((v.pinion ?? '').replace(',', '.'));
  const s = parseFloat((v.spur ?? '').replace(',', '.'));
  return p > 0 && s > 0 ? (s / p).toFixed(2) : '';
};

/** Plain-text version of the filled fields, for sharing by message or e-mail. */
function asText(lang: Lang, car: string, v: SetupValues) {
  const lines = [`RCVEKTOR — Setup ${car}`];
  for (const sec of SECTIONS) {
    const filled = sec.fields.filter((f) => v[f.k]);
    if (!filled.length) continue;
    lines.push('', `■ ${say(lang, sec.title)}`);
    for (const f of filled) {
      const val = f.kind === 'choice' ? say(lang, f.opts.find(([k]) => k === v[f.k])?.[1] ?? v[f.k]) : v[f.k];
      lines.push(`${say(lang, f.l)} : ${val}${f.kind === 'text' && f.unit ? ' ' + f.unit : ''}`);
    }
  }
  return lines.join('\n');
}

// ---- Screen ------------------------------------------------------------------
export function SetupSheetScreen({ visible, car, onClose }: { visible: boolean; car: string; onClose: () => void }) {
  const { lang, t } = useLang();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<SetupValues | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) return;
    setValues(null);
    setDirty(false);
    loadSetup(car).then(setValues).catch(() => setValues({}));
  }, [visible, car]);
  useEffect(() => () => { if (resetTimer.current) clearTimeout(resetTimer.current); }, []);

  const set = (k: string, v: string) => {
    setValues((old) => {
      const next = { ...(old ?? {}) };
      if (v) next[k] = v; else delete next[k];
      return next;
    });
    setDirty(true);
  };

  const save = async (quiet = false) => {
    if (!values) return;
    setSaving(true);
    const online = await saveSetup(car, values).catch(() => null);
    setSaving(false);
    if (online === null) { toast(t("Échec de l'enregistrement", 'Could not save', 'No se pudo guardar')); return; }
    setDirty(false);
    if (!quiet) {
      toast(online
        ? t('Fiche enregistrée sur ton compte', 'Sheet saved to your account', 'Ficha guardada en tu cuenta')
        : t('Fiche enregistrée sur ce téléphone', 'Sheet saved on this phone', 'Ficha guardada en este teléfono'));
    }
  };

  const close = async () => {
    if (dirty) await save(true);
    onClose();
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      resetTimer.current = setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setConfirmReset(false);
    setValues({});
    setDirty(true);
  };

  const share = () => {
    if (values) Share.share({ message: asText(lang, car, values) }).catch(() => {});
  };

  const filled = values ? Object.keys(values).length : 0;
  const total = SECTIONS.reduce((n, s) => n + s.fields.length, 0);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <View style={[st.screen, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={[st.row, st.header]}>
          <Pressable onPress={close} hitSlop={12} accessibilityLabel={t('Retour', 'Back', 'Atrás')}>
            <MaterialIcons name="arrow-back" size={22} color={C.text} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{t('Fiche de réglages', 'Setup sheet', 'Ficha de reglajes')}</Text>
            <Text style={{ color: C.textSecondary, fontSize: 12 }}>
              {car} · {filled}/{total} {t('champs remplis', 'fields filled', 'campos rellenos')}
            </Text>
          </View>
          <Pressable onPress={share} hitSlop={10} style={st.iconBtn} accessibilityLabel={t('Partager', 'Share', 'Compartir')}>
            <MaterialIcons name="ios-share" size={20} color={C.text} />
          </Pressable>
        </View>

        {!values ? (
          <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
              {SECTIONS.map((sec) => (
                <View key={say('FR', sec.title)} style={st.section}>
                  <View style={[st.row, { marginBottom: 12 }]}>
                    <MaterialIcons name={sec.icon} size={18} color={C.accent} />
                    <Text style={st.sectionTitle}>{say(lang, sec.title).toUpperCase()}</Text>
                  </View>
                  <View style={st.grid}>
                    {sec.fields.map((f) =>
                      f.kind === 'text' ? (
                        <TextBox
                          key={f.k}
                          label={say(lang, f.l)}
                          unit={f.unit}
                          value={values[f.k] ?? ''}
                          onChange={(v) => set(f.k, v)}
                          keyboard={f.num ? 'decimal-pad' : 'default'}
                          half={f.half}
                          multiline={f.multiline}
                          placeholder={f.k === 'fdr' ? ratio(values) : f.k === 'date' ? t('JJ/MM/AAAA', 'DD/MM/YYYY', 'DD/MM/AAAA') : ''}
                        />
                      ) : (
                        <Choice
                          key={f.k}
                          label={say(lang, f.l)}
                          opts={f.opts.map(([k, l]) => [k, say(lang, l)])}
                          ends={f.ends && [say(lang, f.ends[0]), say(lang, f.ends[1])]}
                          value={values[f.k]}
                          onChange={(v) => set(f.k, v)}
                        />
                      ),
                    )}
                  </View>
                </View>
              ))}

              <Pressable onPress={reset} style={[st.row, { alignSelf: 'center', padding: 10 }]}>
                <MaterialIcons name="restart-alt" size={18} color={confirmReset ? C.accentBright : C.textMuted} />
                <Text style={{ color: confirmReset ? C.accentBright : C.textMuted, fontSize: 13, marginLeft: 6, fontWeight: '600' }}>
                  {confirmReset
                    ? t('Toucher encore pour tout effacer', 'Tap again to clear everything', 'Toca otra vez para borrar todo')
                    : t('Tout réinitialiser', 'Reset all', 'Restablecer todo')}
                </Text>
              </Pressable>
            </ScrollView>

            <View style={[st.footer, { paddingBottom: insets.bottom + 12 }]}>
              <PrimaryButton
                label={dirty ? t('Enregistrer la fiche', 'Save sheet', 'Guardar ficha') : t('Fiche enregistrée', 'Sheet saved', 'Ficha guardada')}
                icon={dirty ? 'save' : 'check'}
                loading={saving}
                onPress={() => save()}
              />
            </View>
          </KeyboardAvoidingView>
        )}
      </View>
    </Modal>
  );
}

function TextBox(p: {
  label: string; unit?: string; value: string; onChange: (v: string) => void; keyboard: KeyboardTypeOptions;
  half?: boolean; multiline?: boolean; placeholder: string;
}) {
  return (
    <View style={{ width: p.half || p.keyboard !== 'default' ? '48.5%' : '100%' }}>
      <Text style={st.label} numberOfLines={1}>{p.label}</Text>
      <View style={[st.input, p.multiline && { height: 110, alignItems: 'flex-start', paddingVertical: 10 }]}>
        <TextInput
          value={p.value}
          onChangeText={p.onChange}
          keyboardType={p.keyboard}
          placeholder={p.placeholder}
          placeholderTextColor={C.textMuted}
          multiline={p.multiline}
          style={[st.inputText, p.multiline && { height: '100%', textAlignVertical: 'top' }]}
        />
        {!!p.unit && <Text style={{ color: C.textMuted, fontSize: 12, marginLeft: 6 }}>{p.unit}</Text>}
      </View>
    </View>
  );
}

/** Chips: tap one to pick it, tap it again to clear. */
function Choice(p: { label: string; opts: [string, string][]; ends?: [string, string]; value?: string; onChange: (v: string) => void }) {
  return (
    <View style={{ width: '100%' }}>
      <Text style={st.label}>{p.label}</Text>
      <View style={[st.row, { flexWrap: 'wrap', gap: 8 }]}>
        {p.opts.map(([k, l]) => {
          const on = p.value === k;
          return (
            <Pressable
              key={k}
              onPress={() => p.onChange(on ? '' : k)}
              style={[st.chip, on && st.chipOn, p.ends && { flex: 1, minWidth: 0, paddingHorizontal: 0 }]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
            >
              <Text style={{ color: on ? C.onAccent : C.text, fontSize: 13, fontWeight: on ? '700' : '500' }}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
      {p.ends && (
        <View style={[st.row, { justifyContent: 'space-between', marginTop: 6 }]}>
          <Text style={{ color: C.textMuted, fontSize: 11 }}>{p.ends[0]}</Text>
          <Text style={{ color: C.textMuted, fontSize: 11 }}>{p.ends[1]}</Text>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  section: { marginBottom: 14, padding: 16, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  sectionTitle: { color: C.text, fontSize: 13, fontWeight: '800', letterSpacing: 0.8, marginLeft: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  label: { color: C.textSecondary, fontSize: 12, marginBottom: 6 },
  input: {
    flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 10, paddingHorizontal: 12,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.line,
  },
  inputText: { flex: 1, minWidth: 0, color: C.text, fontSize: 14, padding: 0, outlineStyle: 'none' } as object,
  chip: {
    height: 38, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.line,
  },
  chipOn: { backgroundColor: C.accent, borderColor: C.accentBright },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
});
