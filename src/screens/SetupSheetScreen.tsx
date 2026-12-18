// Setup sheet laid out like the paper sheet from the car box: white page, black
// title bars, grey label cells, square check boxes, front/side/top view panels.
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, ImageSourcePropType, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text,
  TextInput, useWindowDimensions, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/ui';
import { useToast } from '../components/Toast';
import { Lang, pick, useLang } from '../lib/i18n';
import { loadSetup, saveSetup, SetupValues } from '../lib/setupSheet';
import { C } from '../theme';

// ---- Fields ------------------------------------------------------------------
type Label = string | [fr: string, en: string, es: string];
type Def = { l: Label; unit?: string; opts?: [key: string, label: Label][] };
const n = (...keys: string[]): [string, Label][] => keys.map((k) => [k, k]);
const FLOAT_STD: [string, Label][] = [['floating', ['Flottant', 'Floating', 'Flotante']], ['standard', 'Standard']];
const YES_NO: [string, Label][] = [['yes', ['Oui', 'Yes', 'Sí']], ['no', ['Non', 'No', 'No']]];
const SHIM: Label = ['Cale', 'Shim', 'Suplemento'];

/** Every field of the sheet, in reading order (also used for sharing and the counter). */
const F: Record<string, Def> = {
  race: { l: ['Course', 'Race', 'Carrera'] },
  track: { l: ['Piste', 'Track', 'Pista'] },
  name: { l: ['Nom', 'Name', 'Nombre'] },
  city: { l: ['Ville / pays', 'City / country', 'Ciudad / país'] },
  contact: { l: 'Contact' },
  date: { l: 'Date' },
  qualif: { l: ['Position qualif.', 'Qualifying position', 'Posición clasif.'] },
  bestLap: { l: ['Meilleur tour', 'Best laptime', 'Mejor vuelta'], unit: 's' },
  finalPos: { l: ['Position finale', 'Final position', 'Posición final'] },
  raceLength: { l: ['Durée de course', 'Race length', 'Duración'], unit: 'min' },
  surface: { l: ['Revêtement', 'Track surface', 'Superficie'], opts: [['carpet', ['Moquette', 'Carpet', 'Moqueta']], ['asphalt', ['Asphalte', 'Asphalt', 'Asfalto']]] },
  layout: { l: ['Tracé', 'Track layout', 'Trazado'], opts: [['technical', ['Technique', 'Technical', 'Técnico']], ['mixed', ['Mixte', 'Mixed', 'Mixto']], ['fast', ['Rapide', 'Fast', 'Rápido']]] },
  traction: { l: 'Traction', opts: [['low', ['Faible', 'Low', 'Baja']], ['medium', ['Moyenne', 'Medium', 'Media']], ['high', ['Forte', 'High', 'Alta']]] },
  csType: { l: ['Type', 'Shock type', 'Tipo'] },
  csSpring: { l: ['Ressort', 'Spring', 'Muelle'] },
  csOil: { l: ['Huile', 'Oil', 'Aceite'], unit: 'cSt' },
  csRebound: { l: ['Rebond', 'Rebound', 'Rebote'], unit: '%' },
  csPiston: { l: 'Piston', opts: [['3', ['3 trous', '3 holes', '3 agujeros']], ['4', ['4 trous', '4 holes', '4 agujeros']]] },
  csHoles: { l: ['Diamètre des trous', 'Piston holes diameter', 'Diámetro agujeros'], opts: [['1.1', '1.1mm'], ['1.2', '1.2mm'], ['1.3', '1.3mm']] },
  csCustomHoles: { l: ['Trous perso', 'Custom holes', 'Agujeros a medida'] },
  csFoam: { l: ['Insert mousse', 'Foam insert', 'Inserto espuma'], opts: YES_NO },
  arbThickness: { l: ['Épaisseur', 'Thickness', 'Grosor'], unit: 'mm' },
  sideTubes: { l: ['Tubes latéraux', 'Side tubes', 'Tubos laterales'], opts: [['1', '✓']] },
  sideTubesOil: { l: ['Huile tubes latéraux', 'Side tubes oil', 'Aceite tubos'], unit: 'cSt' },
  sideShock: { l: ['Amorto latéral', 'Side shock', 'Amort. lateral'], opts: [['1', '✓']] },
  sideShockOil: { l: ['Huile amorto latéral', 'Side shock oil', 'Aceite amort. lateral'], unit: 'cSt' },
  tiresF: { l: ['Pneus avant', 'Front tires', 'Neumáticos del.'] },
  tiresR: { l: ['Pneus arrière', 'Rear tires', 'Neumáticos tras.'] },
  additiveF: { l: ['Additif avant', 'Front additive', 'Aditivo del.'] },
  additiveR: { l: ['Additif arrière', 'Rear additive', 'Aditivo tras.'] },
  addTimingF: { l: ['Temps additif avant', 'Front additive timing', 'Tiempo aditivo del.'] },
  addTimingR: { l: ['Temps additif arrière', 'Rear additive timing', 'Tiempo aditivo tras.'] },
  treatFL: { l: ['Zone traitée AVG', 'Treated area FL', 'Zona tratada DI'] },
  treatFR: { l: ['Zone traitée AVD', 'Treated area FR', 'Zona tratada DD'] },
  treatRL: { l: ['Zone traitée ARG', 'Treated area RL', 'Zona tratada TI'] },
  treatRR: { l: ['Zone traitée ARD', 'Treated area RR', 'Zona tratada TD'] },
  diff: { l: ['Différentiel', 'Diff setting', 'Diferencial'], opts: n('1', '2', '3', '4', '5', '6') },
  pinion: { l: ['Pignon', 'Pinion', 'Piñón'], unit: 'T' },
  spur: { l: ['Couronne', 'Spur gear', 'Corona'], unit: 'T' },
  fdr: { l: ['Rapport final', 'Final drive ratio', 'Relación final'] },
  internalRatio: { l: ['Ratio interne', 'Internal ratio', 'Relación interna'] },
  wheelDia: { l: ['Diamètre roue', 'Wheel diameter', 'Diámetro rueda'], unit: 'mm' },
  motor: { l: ['Moteur', 'Motor', 'Motor'] },
  speedo: { l: ['Variateur', 'Speedo', 'Variador'] },
  batteries: { l: ['Batteries', 'Batteries', 'Baterías'] },
  body: { l: ['Carrosserie', 'Body', 'Carrocería'] },
  servoArm: { l: ['Bras de servo', 'Servo arm', 'Brazo de servo'], opts: FLOAT_STD },
  servoLinkShim: { l: ['Cale biellette servo', 'Servo link shim', 'Supl. bieleta servo'], unit: 'mm' },
  sideShimF: { l: SHIM, unit: 'mm' },
  shockLength: { l: ['Longueur amorto', 'Shock length', 'Longitud amort.'], unit: 'mm' },
  shockPreload: { l: ['Précharge amorto', 'Shock preload', 'Precarga amort.'], unit: 'mm' },
  sideShimR: { l: SHIM, unit: 'mm' },
  servoMount: { l: ['Support de servo', 'Servo mounting', 'Soporte de servo'], opts: FLOAT_STD },
  bumpSteerShim: { l: ['Cale bump steer', 'Bump steer shim', 'Supl. bump steer'], unit: 'mm' },
  wingPosSide: { l: ['Position aileron', 'Wing position', 'Posición alerón'], opts: n('1', '2', '3') },
  droopF: { l: ['Débattement AV', 'Droop', 'Caída del.'], unit: 'mm' },
  rideHeightF: { l: ['Garde au sol AV', 'Front ride height', 'Altura del.'], unit: 'mm' },
  rideHeightMid: { l: ['Garde au sol milieu', 'Mid ride height', 'Altura central'], unit: 'mm' },
  droopR: { l: ['Débattement AR', 'Droop', 'Caída tras.'], unit: 'mm' },
  rideHeightR: { l: ['Garde au sol AR', 'Rear ride height', 'Altura tras.'], unit: 'mm' },
  shim1: { l: SHIM, unit: 'mm' },
  shim2: { l: SHIM, unit: 'mm' },
  upperArmShim: { l: ['Cale bras sup.', 'Upper arm shim', 'Supl. brazo sup.'], unit: 'mm' },
  shim3: { l: SHIM, unit: 'mm' },
  lube: { l: ['Graisse', 'Lube', 'Grasa'], unit: 'cSt' },
  shim4: { l: SHIM, unit: 'mm' },
  frontSpring: { l: ['Ressort', 'Spring', 'Muelle'] },
  lowerArmShim: { l: ['Cale bras inf.', 'Lower arm shim', 'Supl. brazo inf.'], unit: 'mm' },
  sideSpring: { l: ['Ressort latéral', 'Side spring', 'Muelle lateral'] },
  wingShim: { l: ['Cale aileron', 'Wing shim', 'Supl. alerón'], unit: 'mm' },
  rideHeightPos: { l: ['Garde au sol', 'Ride height', 'Altura'], opts: n('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11') },
  caster: { l: ['Chasse', 'Caster', 'Avance'], opts: [['3', '3°'], ['6', '6°'], ['9', '9°'], ['12', '12°']] },
  camber: { l: ['Carrossage', 'Camber', 'Caída'], opts: [['1.0', '1.0°'], ['1.5', '1.5°'], ['2.0', '2.0°'], ['2.5', '2.5°']] },
  comments: { l: ['Commentaires', 'Comments', 'Comentarios'] },
};
const TOTAL = Object.keys(F).length;
const NUMERIC = new Set(['qualif', 'finalPos', 'pinion', 'spur', 'fdr', 'internalRatio']);

const say = (lang: Lang, l: Label) => (typeof l === 'string' ? l : pick(lang, ...l));
const num = (s?: string) => parseFloat((s ?? '').replace(',', '.'));
/** Spur ÷ pinion, final drive ratio (× internal ratio) and distance per motor turn (π × wheel ÷ FDR). */
const gearing = (v: SetupValues) => {
  const pi = num(v.pinion), sp = num(v.spur), inner = num(v.internalRatio), wheel = num(v.wheelDia);
  const spurPin = pi > 0 && sp > 0 ? sp / pi : null;
  const fdr = spurPin !== null && inner > 0 ? spurPin * inner : null;
  const perTurn = fdr !== null && wheel > 0 ? (Math.PI * wheel) / fdr : null;
  return { spurPin, fdr, perTurn };
};
const ratio = (v: SetupValues) => {
  const g = gearing(v);
  const r = g.fdr ?? g.spurPin;
  return r === null ? '' : r.toFixed(2);
};

/** Plain-text version of the filled fields, for sharing by message or e-mail. */
function asText(lang: Lang, car: string, v: SetupValues) {
  const lines = [`RCVEKTOR — Setup sheet ${car}`, ''];
  for (const [k, d] of Object.entries(F)) {
    if (!v[k]) continue;
    const val = d.opts ? say(lang, d.opts.find(([o]) => o === v[k])?.[1] ?? v[k]) : v[k];
    lines.push(`${say(lang, d.l)} : ${val}${d.unit ? ' ' + d.unit : ''}`);
  }
  return lines.join('\n');
}

// ---- Paper look ----------------------------------------------------------------
const PAPER = '#FBFBF8';
const INK = '#141414';
const CELL = '#D9D9D9';
const FAINT = '#8A8A8A';

type Ctx = { v: SetupValues; set: (k: string, val: string) => void; lang: Lang; edit: (k: string) => void };
const SheetCtx = createContext<Ctx>({ v: {}, set: () => {}, lang: 'FR', edit: () => {} });
function useSheet() {
  const c = useContext(SheetCtx);
  const t = (fr: string, en: string, es: string) => pick(c.lang, fr, en, es);
  return { ...c, t, label: (k: string) => say(c.lang, F[k].l) };
}

/** Black bar with the section name, like "TRACK" or "CENTER SHOCK ABSORBER". */
function Bar({ children, italic }: { children: string; italic?: boolean }) {
  return (
    <View style={p.bar}>
      <Text style={[p.barText, italic && { fontStyle: 'italic' }]}>{children.toUpperCase()}</Text>
    </View>
  );
}

function Panel({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[p.panel, style]}>{children}</View>;
}

/** Grey label cell + white box to write in. `inline` puts the label on the left. */
function Box(props: { k: string; inline?: boolean; flex?: number; labelW?: number; tall?: boolean; label?: string; placeholder?: string; noLabel?: boolean }) {
  const { v, set, label } = useSheet();
  const d = F[props.k];
  const numeric = NUMERIC.has(props.k) || (!!d.unit && d.unit !== 'T');
  const input = (
    <View style={[p.inputBox, props.inline && { flex: 1 }, props.tall && { height: 96, alignItems: 'flex-start', paddingTop: 6 }]}>
      <TextInput
        value={v[props.k] ?? ''}
        onChangeText={(text) => set(props.k, text)}
        keyboardType={numeric || NUMERIC.has(props.k) ? 'decimal-pad' : 'default'}
        placeholder={props.placeholder}
        placeholderTextColor={FAINT}
        multiline={props.tall}
        style={[p.input, props.tall && { height: '100%', textAlignVertical: 'top' }]}
      />
      {!!d.unit && <Text style={p.unit}>/{d.unit}</Text>}
    </View>
  );
  if (props.noLabel) return <View style={{ flex: props.flex ?? 1 }}>{input}</View>;
  const text = (props.label ?? label(props.k)).toUpperCase();
  return props.inline ? (
    <View style={[p.row, { flex: props.flex ?? 1, marginBottom: 6, alignItems: 'stretch' }]}>
      <View style={[p.cell, { width: props.labelW ?? 96 }]}><Text style={p.cellText}>{text}</Text></View>
      {input}
    </View>
  ) : (
    <View style={{ flex: props.flex ?? 1 }}>
      <View style={p.cellTop}><Text style={p.cellText} numberOfLines={2}>{text}</Text></View>
      {input}
    </View>
  );
}

function CheckBox({ on, onPress, size = 18 }: { on: boolean; onPress: () => void; size?: number }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={[p.check, { width: size, height: size }, on && { backgroundColor: INK }]}>
      {on && <MaterialIcons name="check" size={size - 4} color="#fff" />}
    </Pressable>
  );
}

/** One check box of a group: ticking it picks `opt`, ticking it again clears the group. */
function Opt({ k, opt, label, before, vertical }: { k: string; opt: string; label?: string | null; before?: boolean; vertical?: boolean }) {
  const { v, set, lang } = useSheet();
  const on = v[k] === opt;
  const toggle = () => set(k, on ? '' : opt);
  const text = label === null ? null : label ?? say(lang, F[k].opts!.find(([o]) => o === opt)![1]);
  const box = <CheckBox on={on} onPress={toggle} />;
  return (
    <Pressable onPress={toggle} style={[vertical ? p.col : p.row, { gap: 5, marginRight: text === null ? 0 : 10, marginBottom: 6, alignItems: 'center' }]}>
      {before && box}
      {text !== null && <Text style={p.optText}>{text.toUpperCase()}</Text>}
      {!before && box}
    </Pressable>
  );
}

// Piston marker (3 or 4 holes), as printed next to the piston boxes.
const Dot = ({ x, y, r = 3 }: { x: number; y: number; r?: number }) => (
  <View style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: INK }} />
);
function PistonMarker({ holes }: { holes: number }) {
  return (
    <View style={[p.ring, { marginRight: 6 }]}>
      {Array.from({ length: holes }, (_, i) => {
        const a = (Math.PI * 2 * i) / holes;
        return <Dot key={i} x={9.5 + Math.cos(a) * 4.5} y={9.5 + Math.sin(a) * 4.5} r={2} />;
      })}
    </View>
  );
}
// Technical drawings of the paper sheet (straightened scans of the photo). Every printed box
// is a tap zone: [field, option or null for a value, x1, y1, x2, y2] in image pixels.
type Spot = [k: string, opt: string | null, x1: number, y1: number, x2: number, y2: number];
type DrawingDef = { src: ImageSourcePropType; w: number; h: number; spots: Spot[] };
const DRAWINGS: Record<'side' | 'front' | 'caster', DrawingDef> = {
  side: {
    src: require('../../assets/setup/setup-side.png'), w: 1200, h: 578,
    spots: [
      ['servoArm', 'floating', 165, 58, 195, 88], ['servoArm', 'standard', 165, 100, 195, 132],
      ['servoLinkShim', null, 310, 55, 470, 100], ['sideShimF', null, 528, 62, 610, 100],
      ['shockLength', null, 805, 64, 885, 100], ['shockPreload', null, 805, 104, 885, 140],
      ['sideShimR', null, 946, 62, 1030, 98],
      ['servoMount', 'floating', 465, 165, 500, 198], ['servoMount', 'standard', 465, 205, 500, 238],
      ['bumpSteerShim', null, 14, 208, 170, 252],
      ['wingPosSide', '1', 1128, 153, 1158, 183], ['wingPosSide', '2', 1145, 176, 1175, 206], ['wingPosSide', '3', 1157, 197, 1187, 227],
      ['droopF', null, 100, 480, 158, 524], ['rideHeightF', null, 172, 478, 232, 522], ['rideHeightMid', null, 645, 476, 715, 520],
      ['droopR', null, 825, 476, 880, 520], ['rideHeightR', null, 1088, 478, 1145, 522],
    ],
  },
  front: {
    src: require('../../assets/setup/setup-front.png'), w: 1200, h: 628,
    spots: [
      ['shim1', null, 225, 108, 305, 150], ['shim2', null, 225, 208, 305, 245], ['upperArmShim', null, 387, 110, 540, 150],
      ['shim3', null, 30, 310, 110, 352], ['lube', null, 27, 420, 110, 462], ['shim4', null, 24, 522, 105, 565],
      ['frontSpring', null, 232, 528, 348, 566], ['lowerArmShim', null, 370, 522, 530, 562],
      ['sideSpring', null, 607, 515, 758, 558], ['wingShim', null, 1050, 512, 1160, 552],
      ...Array.from({ length: 11 }, (_, i): Spot => ['rideHeightPos', String(i + 1), 622 + 51.5 * i, 162, 655 + 51.5 * i, 195]),
    ],
  },
  caster: {
    src: require('../../assets/setup/setup-caster.png'), w: 1200, h: 394,
    spots: [
      ['caster', '3', 37, 212, 67, 242], ['caster', '6', 110, 212, 140, 242], ['caster', '9', 178, 215, 208, 245], ['caster', '12', 250, 212, 280, 242],
      ['camber', '1.0', 882, 245, 915, 278], ['camber', '1.5', 955, 245, 987, 278], ['camber', '2.0', 1027, 243, 1060, 276], ['camber', '2.5', 1100, 243, 1132, 276],
    ],
  },
};
const ROUND = new Set(['wingPosSide']);

/** The scanned drawing with its printed boxes turned into fields. */
function Drawing({ d }: { d: DrawingDef }) {
  const { v, set, edit } = useSheet();
  const [scale, setScale] = useState(0);
  const pct = (a: number, total: number) => `${(a / total) * 100}%` as const;
  return (
    <View
      onLayout={(e) => setScale(e.nativeEvent.layout.width / d.w)}
      style={{ width: '100%', aspectRatio: d.w / d.h, marginBottom: 10, borderWidth: 1, borderColor: INK, backgroundColor: '#fff', overflow: 'hidden' }}
    >
      <Image source={d.src} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
      {d.spots.map(([k, opt, x1, y1, x2, y2]) => {
        const box = { position: 'absolute' as const, left: pct(x1, d.w), top: pct(y1, d.h), width: pct(x2 - x1, d.w), height: pct(y2 - y1, d.h) };
        if (opt !== null) {
          const on = v[k] === opt;
          const size = Math.min(x2 - x1, y2 - y1) * scale;
          return (
            <Pressable key={k + opt} onPress={() => set(k, on ? '' : opt)} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              style={[box, { alignItems: 'center', justifyContent: 'center' }, ROUND.has(k) ? { borderRadius: 999 } : null, on ? { backgroundColor: C.accent, borderRadius: ROUND.has(k) ? 999 : 3 } : { backgroundColor: 'rgba(227,6,19,0.10)' }]}>
              {on && <MaterialIcons name="check" size={Math.max(8, size * 0.85)} color="#fff" />}
            </Pressable>
          );
        }
        const val = v[k] ?? '';
        return (
          <Pressable key={k} onPress={() => edit(k)} style={[box, { justifyContent: 'center', paddingHorizontal: 3 * scale + 1 }, !val && { backgroundColor: 'rgba(227,6,19,0.10)' }]}>
            {!!val && (
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: C.accentDeep, fontWeight: '800', fontSize: Math.max(8, Math.min((y2 - y1) * scale * 0.62, 18)) }}>
                {val}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// ---- Sheet layout (left column, then right column, like the paper) -------------
function LeftColumn({ wide }: { wide: boolean }) {
  const { v, set, t, label } = useSheet();
  return (
    <View style={wide ? { flex: 1 } : undefined}>
      <Panel><Box k="race" inline /><Box k="track" inline /></Panel>
      <Panel><Box k="name" inline /><Box k="city" inline /><Box k="contact" inline /></Panel>
      <Panel><Box k="date" inline placeholder={t('JJ/MM/AAAA', 'DD/MM/YYYY', 'DD/MM/AAAA')} /></Panel>
      <Panel style={[p.row, { gap: 6, alignItems: 'flex-end' }]}>
        <Box k="qualif" /><Box k="bestLap" /><Box k="finalPos" /><Box k="raceLength" />
      </Panel>

      <Bar>{t('Piste', 'Track', 'Pista')}</Bar>
      <Panel>
        {(['surface', 'layout', 'traction'] as const).map((k) => (
          <View key={k} style={[p.row, { flexWrap: 'wrap' }]}>
            <Text style={[p.optText, { width: 100, marginBottom: 6 }]}>{label(k).toUpperCase()}</Text>
            {F[k].opts!.map(([o]) => <Opt key={o} k={k} opt={o} before />)}
          </View>
        ))}
      </Panel>

      <Bar>{t('Amortisseur central', 'Center shock absorber', 'Amortiguador central')}</Bar>
      <Panel>
        <View style={[p.row, { gap: 6, alignItems: 'flex-end' }]}>
          <Box k="csType" /><Box k="csSpring" /><Box k="csOil" /><Box k="csRebound" />
        </View>
        <View style={[p.row, { marginTop: 10, alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }]}>
          <View>
            <Text style={p.optText}>PISTON</Text>
            {(['3', '4'] as const).map((o) => (
              <View key={o} style={[p.row, { marginTop: 6 }]}>
                <PistonMarker holes={+o} />
                <Opt k="csPiston" opt={o} before />
              </View>
            ))}
          </View>
          <View style={{ flex: 1, minWidth: 150 }}>
            <Text style={p.optText}>{label('csHoles').toUpperCase()} /Ø</Text>
            <View style={[p.row, { marginTop: 6, alignItems: 'flex-start', gap: 6 }]}>
              <View>{F.csHoles.opts!.map(([o]) => <Opt key={o} k="csHoles" opt={o} before />)}</View>
              <Box k="csCustomHoles" />
            </View>
          </View>
          <View>
            <Text style={p.optText}>{label('csFoam').toUpperCase()}</Text>
            <View style={[p.row, { marginTop: 6 }]}><Opt k="csFoam" opt="yes" /><Opt k="csFoam" opt="no" /></View>
          </View>
        </View>
      </Panel>

      <Bar>{t('Barre anti-roulis', 'Anti-roll bar', 'Barra estabilizadora')}</Bar>
      <Panel><Box k="arbThickness" inline labelW={120} /></Panel>
      <Panel>
        {([['sideTubes', 'sideTubesOil'], ['sideShock', 'sideShockOil']] as const).map(([k, oil]) => (
          <View key={k} style={p.row}>
            <View style={[p.cell, { width: 120, borderRightWidth: 1, marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <Text style={p.cellText}>{label(k).toUpperCase()}</Text>
              <CheckBox on={v[k] === '1'} onPress={() => set(k, v[k] === '1' ? '' : '1')} size={16} />
            </View>
            <Text style={{ marginHorizontal: 6, marginBottom: 6, color: INK }}>→</Text>
            <Box k={oil} inline labelW={52} label={t('Huile', 'Oil', 'Aceite')} />
          </View>
        ))}
      </Panel>

      <View style={[p.bar, p.row, { justifyContent: 'space-between', paddingHorizontal: 12 }]}>
        <Text style={p.barText}>{t('AVANT', 'FRONT', 'DELANTE')}</Text>
        <Text style={p.barText}>{t('PNEUS', 'TIRES', 'NEUMÁTICOS')}</Text>
        <Text style={p.barText}>{t('ARRIÈRE', 'REAR', 'DETRÁS')}</Text>
      </View>
      <Panel>
        {([
          ['tiresF', 'tiresR', t('Pneus', 'Tires', 'Neumáticos')],
          ['additiveF', 'additiveR', t('Additif', 'Additive', 'Aditivo')],
          ['addTimingF', 'addTimingR', t('Temps additif', 'Additive timing', 'Tiempo aditivo')],
        ] as const).map(([a, b, mid]) => (
          <View key={a} style={[p.row, { marginBottom: 6 }]}>
            <Box k={a} noLabel />
            <Text style={[p.optText, { width: 84, textAlign: 'center' }]}>{mid.toUpperCase()}</Text>
            <Box k={b} noLabel />
          </View>
        ))}
        <View style={[p.row, { marginTop: 4, alignItems: 'flex-end' }]}>
          <TreatBox k="treatFL" label={t('AV GAUCHE', 'FRONT LEFT', 'DEL. IZQ.')} />
          <TreatBox k="treatFR" label={t('AV DROIT', 'FRONT RIGHT', 'DEL. DER.')} />
          <Text style={[p.optText, { width: 64, textAlign: 'center', alignSelf: 'center' }]}>
            {t('ZONE\nTRAITÉE\nADDITIF', 'ADDITIVE\nTREATED\nAREA', 'ZONA\nTRATADA\nADITIVO')}
          </Text>
          <TreatBox k="treatRL" label={t('AR GAUCHE', 'REAR LEFT', 'TRAS. IZQ.')} />
          <TreatBox k="treatRR" label={t('AR DROIT', 'REAR RIGHT', 'TRAS. DER.')} />
        </View>
      </Panel>

      <Bar>{t('Différentiel', 'Diff setting', 'Diferencial')}</Bar>
      <Panel>
        <View style={[p.row, { justifyContent: 'space-between' }]}>
          {F.diff.opts!.map(([o]) => <Opt key={o} k="diff" opt={o} label={null} />)}
        </View>
        <LinearGradient colors={['#ECECEA', INK]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 8 }} />
        <View style={[p.row, { justifyContent: 'space-between', marginTop: 4 }]}>
          <Text style={p.optText}>{t('SOUPLE', 'LOOSE', 'SUELTO')}</Text>
          <Text style={p.optText}>{t('MOYEN', 'MEDIUM', 'MEDIO')}</Text>
          <Text style={p.optText}>{t('DUR', 'TIGHT', 'DURO')}</Text>
        </View>
      </Panel>

      {wide ? <Electronics /> : <RunningGear wide={false} />}
    </View>
  );
}

function Electronics() {
  const { t } = useSheet();
  return (
    <>
      <Bar italic>{t('Électronique', 'Electronics', 'Electrónica')}</Bar>
      <Panel><Box k="motor" inline /><Box k="speedo" inline /><Box k="batteries" inline /></Panel>
    </>
  );
}

/**
 * Gearing, ratio, electronics and body. On a wide screen they go under the drawings (electronics
 * stays on the left) to even out the two columns.
 */
function RunningGear({ wide }: { wide: boolean }) {
  const { v, t } = useSheet();
  return (
    <>
      <Bar italic>{t('Transmission', 'Gearing', 'Transmisión')}</Bar>
      <Panel style={[p.row, { gap: 8, alignItems: 'flex-end' }]}>
        <Box k="pinion" /><Box k="spur" /><Box k="fdr" placeholder={ratio(v)} />
      </Panel>

      <RatioPanel />

      {!wide && <Electronics />}

      <Bar>{t('Carrosserie', 'Body', 'Carrocería')}</Bar>
      <Panel><Box k="body" noLabel /></Panel>
    </>
  );
}

/** Final drive ratio calculator: fills itself from pinion, spur, internal ratio and wheel size. */
function RatioPanel() {
  const { v, t, lang } = useSheet();
  const g = gearing(v);
  const f = (x: number | null, d = 2) => (x === null ? '—' : x.toFixed(d).replace('.', lang === 'EN' ? '.' : ','));
  return (
    <>
      <Bar>{t('Ratio', 'Ratio', 'Relación')}</Bar>
      <Panel>
        <View style={[p.row, { gap: 8, alignItems: 'flex-end' }]}>
          <Box k="internalRatio" placeholder={t('voir notice', 'see manual', 'ver manual')} />
          <Box k="wheelDia" />
        </View>
        <View style={[p.row, { gap: 8, marginTop: 8, alignItems: 'flex-end' }]}>
          <Result label={t('Couronne ÷ pignon', 'Spur ÷ pinion', 'Corona ÷ piñón')} value={f(g.spurPin)} />
          <Result label={t('Ratio final (FDR)', 'Final drive (FDR)', 'Relación final (FDR)')} value={f(g.fdr)} />
          <Result
            label={t('Distance / tour moteur', 'Distance / motor turn', 'Distancia / vuelta motor')}
            value={g.perTurn === null ? '—' : f(g.perTurn, 1) + ' mm'}
          />
        </View>
        <Text style={[p.note, { marginTop: 10 }]}>
          {t(
            'Ratio final = (couronne ÷ pignon) × ratio interne (différentiel / boîte, voir la notice) : le nombre de tours moteur pour un tour de roue. Distance par tour moteur = (π × diamètre roue) ÷ ratio final, à titre indicatif.',
            'Final drive ratio = (spur ÷ pinion) × internal ratio (diff / gearbox, see the manual): motor turns for one wheel turn. Distance per motor turn = (π × wheel diameter) ÷ final ratio, as a guide.',
            'Relación final = (corona ÷ piñón) × relación interna (diferencial / caja, ver el manual): vueltas de motor por vuelta de rueda. Distancia por vuelta de motor = (π × diámetro rueda) ÷ relación final, orientativa.',
          )}
        </Text>
        <Text style={[p.note, { marginTop: 6 }]}>
          <Text style={{ fontWeight: '800' }}>{t('Ratio élevé (tirer court) : ', 'High ratio (short gearing): ', 'Relación alta (desarrollo corto): ')}</Text>
          {t("plus de couple et d'accélération, moins de vitesse de pointe, moteur moins chaud.", 'more torque and acceleration, less top speed, cooler motor.', 'más par y aceleración, menos velocidad punta, motor menos caliente.')}
        </Text>
        <Text style={[p.note, { marginTop: 4 }]}>
          <Text style={{ fontWeight: '800' }}>{t('Ratio faible (tirer long) : ', 'Low ratio (long gearing): ', 'Relación baja (desarrollo largo): ')}</Text>
          {t('plus de vitesse de pointe, mais plus de chauffe et de consommation si le moteur force.', 'more top speed, but more heat and power draw if the motor struggles.', 'más velocidad punta, pero más calor y consumo si el motor fuerza.')}
        </Text>
      </Panel>
    </>
  );
}

/** Computed value in a grey box (not editable). */
function Result({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={p.cellTop}><Text style={p.cellText} numberOfLines={2}>{label.toUpperCase()}</Text></View>
      <View style={[p.inputBox, { backgroundColor: '#F1F1EE' }]}>
        <Text style={[p.input, { fontWeight: '800' }]}>{value}</Text>
      </View>
    </View>
  );
}

/** Tyre outline with tread lines; write which part got additive. */
function TreatBox({ k, label }: { k: string; label: string }) {
  const { v, set } = useSheet();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[p.optText, { fontSize: 7, textAlign: 'center' }]}>{label}</Text>
      <View style={p.treat}>
        <View style={[p.row, StyleSheet.absoluteFill, { justifyContent: 'space-evenly', alignItems: 'stretch' }]}>
          {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 1, backgroundColor: '#BBB' }} />)}
        </View>
        <TextInput value={v[k] ?? ''} onChangeText={(text) => set(k, text)} style={[p.input, { textAlign: 'center' }]} />
      </View>
    </View>
  );
}

function RightColumn({ wide }: { wide: boolean }) {
  const { t } = useSheet();
  return (
    <View style={wide ? { flex: 1 } : undefined}>
      <Text style={[p.optText, { marginBottom: 6, fontSize: 10, color: FAINT }]}>
        {t('Touche une case du dessin pour la remplir.', 'Tap a box on the drawing to fill it in.', 'Toca una casilla del dibujo para rellenarla.')}
      </Text>
      <Panel><Drawing d={DRAWINGS.side} /></Panel>
      <Panel><Drawing d={DRAWINGS.front} /></Panel>
      <Panel><Drawing d={DRAWINGS.caster} /></Panel>
      {wide && <RunningGear wide />}
    </View>
  );
}

/** Small window to type the value of a box tapped on a drawing. */
function FieldEditor({ k, value, lang, onDone }: { k: string; value: string; lang: Lang; onDone: (val: string | null) => void }) {
  const [text, setText] = useState(value);
  const d = F[k];
  const t = (fr: string, en: string, es: string) => pick(lang, fr, en, es);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 10 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => onDone(null)} />
      <View style={p.editor}>
        <Text style={[p.cellText, { fontSize: 12, marginBottom: 8 }]}>{say(lang, d.l).toUpperCase()}</Text>
        <View style={[p.inputBox, { minHeight: 46 }]}>
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => onDone(text.trim())}
            keyboardType={d.unit && d.unit !== 'T' ? 'decimal-pad' : 'default'}
            returnKeyType="done"
            style={[p.input, { fontSize: 18 }]}
          />
          {!!d.unit && <Text style={[p.unit, { fontSize: 13 }]}>{d.unit}</Text>}
        </View>
        <View style={[p.row, { justifyContent: 'flex-end', gap: 10, marginTop: 12 }]}>
          {!!value && (
            <Pressable onPress={() => onDone('')} style={[p.reset, { backgroundColor: '#fff' }]}>
              <Text style={p.resetText}>{t('Effacer', 'Clear', 'Borrar')}</Text>
            </Pressable>
          )}
          <Pressable onPress={() => onDone(text.trim())} style={[p.reset, { backgroundColor: C.accent, borderColor: C.accent }]}>
            <Text style={[p.resetText, { color: '#fff' }]}>OK</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ---- Screen ------------------------------------------------------------------
export function SetupSheetScreen({ visible, car, onClose }: { visible: boolean; car: string; onClose: () => void }) {
  const { lang, t } = useLang();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [values, setValues] = useState<SetupValues | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) return;
    setValues(null);
    setDirty(false);
    loadSetup(car).then(setValues).catch(() => setValues({}));
  }, [visible, car]);
  useEffect(() => () => { if (resetTimer.current) clearTimeout(resetTimer.current); }, []);

  const set = (k: string, val: string) => {
    setValues((old) => {
      const next = { ...(old ?? {}) };
      if (val) next[k] = val; else delete next[k];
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

  const filled = values ? Object.keys(values).filter((k) => k in F).length : 0;
  const wide = width >= 760;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <View style={[st.screen, { paddingTop: insets.top }]}>
        <View style={[st.row, st.header]}>
          <Pressable onPress={close} hitSlop={12} accessibilityLabel={t('Retour', 'Back', 'Atrás')}>
            <MaterialIcons name="arrow-back" size={22} color={C.text} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{t('Fiche de réglages', 'Setup sheet', 'Ficha de reglajes')}</Text>
            <Text style={{ color: C.textSecondary, fontSize: 12 }}>
              {car} · {filled}/{TOTAL} {t('champs remplis', 'fields filled', 'campos rellenos')}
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
            <ScrollView contentContainerStyle={{ padding: 10, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
              <SheetCtx.Provider value={{ v: values, set, lang, edit: setEditing }}>
                <View style={p.page}>
                  <View style={[p.row, { justifyContent: 'space-between', marginBottom: 10, borderBottomWidth: 2, borderBottomColor: INK, paddingBottom: 6 }]}>
                    <Text style={p.title}>SET-UP SHEET</Text>
                    <Text style={p.titleCar}>RCVEKTOR {car.toUpperCase()}</Text>
                  </View>

                  <View style={wide ? [p.row, { alignItems: 'flex-start', gap: 10 }] : undefined}>
                    <LeftColumn wide={wide} />
                    <RightColumn wide={wide} />
                  </View>

                  <View style={[p.panel, p.row, { alignItems: 'stretch' }]}>
                    <View style={[p.cell, { width: 96 }]}><Text style={p.cellText}>{t('COMMENTAIRES', 'COMMENTS', 'COMENTARIOS')}</Text></View>
                    <Box k="comments" noLabel tall />
                  </View>

                  <View style={[p.row, { justifyContent: 'flex-end' }]}>
                    <Pressable onPress={reset} style={[p.reset, confirmReset && { backgroundColor: C.accent, borderColor: C.accent }]}>
                      <Text style={[p.resetText, confirmReset && { color: '#fff' }]}>
                        {confirmReset ? t('Confirmer ?', 'Confirm?', '¿Confirmar?') : t('tout effacer', 'reset all', 'borrar todo')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </SheetCtx.Provider>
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
        {editing && values && (
          <FieldEditor k={editing} value={values[editing] ?? ''} lang={lang} onDone={(val) => { if (val !== null) set(editing, val); setEditing(null); }} />
        )}
      </View>
    </Modal>
  );
}

// App chrome around the page (dark, like the rest of the app)
const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
});

// The paper sheet itself
const p = StyleSheet.create({
  page: { backgroundColor: PAPER, borderRadius: 4, padding: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flexDirection: 'column' },
  title: { color: INK, fontSize: 22, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 },
  titleCar: { color: INK, fontSize: 13, fontWeight: '900', fontStyle: 'italic' },
  bar: { backgroundColor: INK, paddingVertical: 5, alignItems: 'center', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  barText: { color: '#fff', fontSize: 12, fontWeight: '900', letterSpacing: 0.6 },
  panel: { borderWidth: 1.5, borderColor: INK, padding: 8, marginBottom: 10, backgroundColor: '#ECECEA' },
  mini: { borderWidth: 1, borderColor: INK, backgroundColor: PAPER },
  cell: { backgroundColor: CELL, borderWidth: 1, borderColor: INK, borderRightWidth: 0, paddingHorizontal: 6, paddingVertical: 4, minHeight: 32, justifyContent: 'center' },
  cellTop: { backgroundColor: CELL, borderWidth: 1, borderColor: INK, borderBottomWidth: 0, paddingHorizontal: 5, paddingVertical: 3 },
  cellText: { color: INK, fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  inputBox: { flexDirection: 'row', alignItems: 'center', minHeight: 32, backgroundColor: '#fff', borderWidth: 1, borderColor: INK, paddingHorizontal: 6 },
  input: { flex: 1, minWidth: 0, color: INK, fontSize: 14, padding: 0, outlineStyle: 'none' } as object,
  unit: { color: FAINT, fontSize: 9, marginLeft: 2 },
  note: { color: INK, fontSize: 10, lineHeight: 14 },
  optText: { color: INK, fontSize: 9, fontWeight: '700' },
  check: { borderWidth: 1.5, borderColor: INK, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  ring: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: INK, backgroundColor: '#fff' },
  treat: { width: '86%', height: 60, borderWidth: 1, borderColor: INK, backgroundColor: '#fff', marginTop: 4, justifyContent: 'center' },
  reset: { borderWidth: 1.5, borderColor: INK, backgroundColor: CELL, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 3 },
  editor: { marginTop: 90, marginHorizontal: 16, alignSelf: 'center', width: '92%', maxWidth: 420, backgroundColor: PAPER, borderWidth: 1.5, borderColor: INK, borderRadius: 6, padding: 14 },
  resetText: { color: INK, fontSize: 12, fontWeight: '900', fontStyle: 'italic' },
});
