// Setup sheet laid out like the paper sheet from the car box: white page, black
// title bars, grey label cells, square check boxes, front/side/top view panels.
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text,
  TextInput, useWindowDimensions, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/ui';
import { FrontSuspensionDrawing, SideViewDrawing, TopViewDrawing } from '../components/SetupDrawings';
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
  rideHeightPos: { l: ['Garde au sol', 'Ride height', 'Altura'], opts: n('1', '2', '3', '4', '5', '6', '7', '8', '9', '10') },
  caster: { l: ['Chasse', 'Caster', 'Avance'], opts: [['3', '3°'], ['6', '6°'], ['9', '9°'], ['12', '12°']] },
  camber: { l: ['Carrossage', 'Camber', 'Caída'], opts: [['1.0', '1.0°'], ['1.5', '1.5°'], ['2.0', '2.0°'], ['2.5', '2.5°']] },
  toeOut: { l: ['Pincement (ouv.)', 'Toe out', 'Convergencia (ap.)'], unit: 'deg' },
  chassis: { l: ['Châssis', 'Chassis', 'Chasis'], opts: [['gr25', 'Graphite 2.5mm'], ['gr20', 'Graphite 2.0mm'], ['alu', 'Alu'], ['aluflex', 'Alu flex']] },
  podLink: { l: ['Biellette de pod', 'Pod link', 'Bieleta del pod'], opts: [['outer', ['Extérieur', 'Outer', 'Exterior']], ['inner', ['Intérieur', 'Inner', 'Interior']]] },
  battery: { l: ['Position batterie', 'Battery position', 'Posición batería'], opts: [['inline', ['En ligne', 'Inline', 'En línea']], ['cross', ['En travers', 'Cross chassis', 'Transversal']]] },
  rearWing: { l: ['Aileron arrière', 'Rear wing', 'Alerón trasero'], opts: [['standard', 'Standard']] },
  armBrace: { l: ['Renfort de bras', 'Arm brace', 'Refuerzo de brazo'], opts: YES_NO },
  ackermann: { l: ['Position Ackermann', 'Ackermann position', 'Posición Ackermann'], opts: n('1', '2', '3') },
  frontSpoiler: { l: ['Becquet avant', 'Front spoiler', 'Alerón delantero'], opts: [['low', ['Faible appui', 'Low downforce', 'Baja carga']], ['high', ['Fort appui', 'High downforce', 'Alta carga']]] },
  steeringAngle: { l: ['Angle de braquage', 'Steering angle', 'Ángulo de giro'], unit: '°' },
  frontWidthShim: { l: ['Cale largeur AV', 'Front width shim', 'Supl. ancho del.'], unit: 'mm' },
  rearWidthShim: { l: ['Cale largeur AR', 'Rear width shim', 'Supl. ancho tras.'], unit: 'mm' },
  rearWingPos: { l: ['Position aileron arrière', 'Rear wing position', 'Posición alerón trasero'], opts: n('1', '2', '3', '4', '5', '6', '7', '8') },
  comments: { l: ['Commentaires', 'Comments', 'Comentarios'] },
};
const TOTAL = Object.keys(F).length;
const NUMERIC = new Set(['qualif', 'finalPos', 'pinion', 'spur', 'fdr']);

const say = (lang: Lang, l: Label) => (typeof l === 'string' ? l : pick(lang, ...l));
const ratio = (v: SetupValues) => {
  const pi = parseFloat((v.pinion ?? '').replace(',', '.'));
  const sp = parseFloat((v.spur ?? '').replace(',', '.'));
  return pi > 0 && sp > 0 ? (sp / pi).toFixed(2) : '';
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

type Ctx = { v: SetupValues; set: (k: string, val: string) => void; lang: Lang };
const SheetCtx = createContext<Ctx>({ v: {}, set: () => {}, lang: 'FR' });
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

/** Small titled box holding check boxes, like "SERVO ARM  floating □  standard □". */
function CheckPanel({ k, title, style }: { k: string; title?: string; style?: object }) {
  const { label } = useSheet();
  return (
    <View style={[p.mini, style]}>
      <View style={p.cellTop}><Text style={p.cellText}>{(title ?? label(k)).toUpperCase()}</Text></View>
      <View style={{ padding: 6, paddingBottom: 0 }}>
        {F[k].opts!.map(([o]) => (
          <View key={o} style={[p.row, { justifyContent: 'space-between' }]}>
            <Opt k={k} opt={o} />
          </View>
        ))}
      </View>
    </View>
  );
}

// Simple markers drawn for the position rows (piston, ride height, caster, camber, wing).
const Dot = ({ x, y, r = 3 }: { x: number; y: number; r?: number }) => (
  <View style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: INK }} />
);
function RingMarker({ i, count }: { i: number; count: number }) {
  const a = (Math.PI * 2 * i) / count - Math.PI / 2;
  return <View style={p.ring}><Dot x={9.5 + Math.cos(a) * 5} y={9.5 + Math.sin(a) * 5} r={2.5} /></View>;
}
function SlotMarker({ i }: { i: number }) {
  return <View style={[p.ring, { width: 34, borderRadius: 11 }]}><Dot x={8 + i * 5.5} y={9.5} /></View>;
}
function TwinMarker({ i }: { i: number }) {
  return (
    <View style={{ height: 40, alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={p.ring}><Dot x={9.5 - i * 1.5} y={9.5} /></View>
      <View style={[p.ring, { width: 17, height: 17 }]}><Dot x={7 + i * 1.5} y={7} r={2.5} /></View>
    </View>
  );
}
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
function FrontRear() {
  const { t } = useSheet();
  return (
    <View style={[p.row, { justifyContent: 'space-between', marginTop: 6 }]}>
      <Text style={p.optText}>{t('AVANT', 'FRONT', 'DELANTE')}</Text>
      <Text style={p.optText}>{t('ARRIÈRE', 'REAR', 'DETRÁS')}</Text>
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

      <Bar italic>{t('Transmission', 'Gearing', 'Transmisión')}</Bar>
      <Panel style={[p.row, { gap: 8, alignItems: 'flex-end' }]}>
        <Box k="pinion" /><Box k="spur" /><Box k="fdr" placeholder={ratio(v)} />
      </Panel>

      <Bar italic>{t('Électronique', 'Electronics', 'Electrónica')}</Bar>
      <Panel><Box k="motor" inline /><Box k="speedo" inline /><Box k="batteries" inline /></Panel>

      <Bar>{t('Carrosserie', 'Body', 'Carrocería')}</Bar>
      <Panel><Box k="body" noLabel /></Panel>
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
  const { t, label } = useSheet();
  const optLabel = (k: string, l: Label) => (typeof l === 'string' ? l : label(k));
  return (
    <View style={wide ? { flex: 1 } : undefined}>
      {/* Side view */}
      <Panel>
        <SideViewDrawing />
        <View style={[p.row, { gap: 6, flexWrap: 'wrap', alignItems: 'flex-start' }]}>
          <CheckPanel k="servoArm" style={{ minWidth: 130, flex: 1 }} />
          <View style={{ flex: 1, minWidth: 130, gap: 6 }}>
            <Box k="servoLinkShim" />
            <CheckPanel k="servoMount" />
          </View>
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, alignItems: 'flex-end' }]}>
          <Box k="bumpSteerShim" /><Box k="sideShimF" /><Box k="sideShimR" />
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, alignItems: 'flex-end' }]}>
          <View style={{ flex: 2 }}>
            <View style={[p.cellTop, { backgroundColor: INK }]}><Text style={[p.cellText, { color: '#fff' }]}>{t('AMORTISSEUR', 'SHOCK ABSORBER', 'AMORTIGUADOR')}</Text></View>
            <View style={[p.row, { gap: 6, alignItems: 'flex-end' }]}>
              <Box k="shockLength" label={t('Longueur', 'Shock length', 'Longitud')} />
              <Box k="shockPreload" label={t('Précharge', 'Shock preload', 'Precarga')} />
            </View>
          </View>
          <View style={[p.mini, { flex: 1 }]}>
            <View style={p.cellTop}><Text style={p.cellText}>{t('POS. AILERON', 'WING POSITION', 'POS. ALERÓN')}</Text></View>
            <View style={[p.row, { justifyContent: 'space-around', paddingTop: 4 }]}>
              {F.wingPosSide.opts!.map(([o]) => <Opt key={o} k="wingPosSide" opt={o} vertical />)}
            </View>
          </View>
        </View>
        <View style={[p.row, { gap: 4, marginTop: 6, alignItems: 'flex-end' }]}>
          <Box k="droopF" label={t('Débatt.', 'Droop', 'Caída')} />
          <Box k="rideHeightF" label={t('G. sol AV', 'Front ride height', 'Altura del.')} />
          <Box k="rideHeightMid" label={t('G. sol milieu', 'Mid ride height', 'Altura central')} />
          <Box k="droopR" label={t('Débatt.', 'Droop', 'Caída')} />
          <Box k="rideHeightR" label={t('G. sol AR', 'Rear ride height', 'Altura tras.')} />
        </View>
        <FrontRear />
      </Panel>

      {/* Front suspension + ride height */}
      <Panel>
        <FrontSuspensionDrawing />
        <View style={[p.row, { gap: 6, alignItems: 'flex-end' }]}>
          <Box k="shim1" /><Box k="shim2" /><Box k="upperArmShim" />
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, alignItems: 'flex-end' }]}>
          <Box k="shim3" /><Box k="lube" /><Box k="shim4" />
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, alignItems: 'flex-end' }]}>
          <Box k="frontSpring" /><Box k="lowerArmShim" /><Box k="sideSpring" /><Box k="wingShim" />
        </View>
        <View style={[p.mini, { marginTop: 8 }]}>
          <View style={[p.cellTop, { backgroundColor: INK }]}><Text style={[p.cellText, { color: '#fff', textAlign: 'center' }]}>{t('GARDE AU SOL', 'RIDE HEIGHT', 'ALTURA')}</Text></View>
          <View style={[p.row, { justifyContent: 'space-between', padding: 6, paddingBottom: 0 }]}>
            {F.rideHeightPos.opts!.map(([o], i) => (
              <View key={o} style={{ alignItems: 'center', gap: 4 }}>
                <RingMarker i={i} count={10} />
                <Opt k="rideHeightPos" opt={o} label={null} />
              </View>
            ))}
          </View>
        </View>
        <FrontRear />
      </Panel>

      {/* Caster + camber */}
      <Panel style={[p.row, { gap: 8, flexWrap: 'wrap', alignItems: 'stretch' }]}>
        <View style={[p.mini, { flex: 1, minWidth: 150 }]}>
          <View style={p.cellTop}><Text style={[p.cellText, { textAlign: 'center' }]}>{t('CHASSE', 'CASTER', 'AVANCE')}</Text></View>
          <View style={[p.row, { justifyContent: 'space-around', padding: 6, paddingBottom: 0, alignItems: 'flex-end' }]}>
            {F.caster.opts!.map(([o, l], i) => (
              <View key={o} style={{ alignItems: 'center', gap: 4 }}>
                <SlotMarker i={i} />
                <Text style={p.optText}>{optLabel('caster', l)}</Text>
                <Opt k="caster" opt={o} label={null} />
              </View>
            ))}
          </View>
        </View>
        <View style={[p.mini, { flex: 1, minWidth: 150 }]}>
          <View style={p.cellTop}><Text style={[p.cellText, { textAlign: 'center' }]}>{t('CARROSSAGE', 'CAMBER', 'CAÍDA')}</Text></View>
          <View style={[p.row, { justifyContent: 'space-around', padding: 6, paddingBottom: 0, alignItems: 'flex-end' }]}>
            {F.camber.opts!.map(([o, l], i) => (
              <View key={o} style={{ alignItems: 'center', gap: 4 }}>
                <TwinMarker i={i} />
                <Text style={p.optText}>{optLabel('camber', l)}</Text>
                <Opt k="camber" opt={o} label={null} />
              </View>
            ))}
          </View>
        </View>
      </Panel>

      {/* Top view */}
      <Panel>
        <TopViewDrawing />
        <View style={[p.row, { gap: 6, flexWrap: 'wrap', alignItems: 'flex-start' }]}>
          <View style={{ flex: 1, minWidth: 90 }}><Box k="toeOut" label={t('Pincement ouv.', 'Toe out', 'Converg. ap.')} /></View>
          <CheckPanel k="chassis" style={{ flex: 2, minWidth: 170 }} />
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, flexWrap: 'wrap', alignItems: 'flex-start' }]}>
          <CheckPanel k="podLink" title={t('Biellette pod G = D', 'Pod link L = R', 'Bieleta pod I = D')} style={{ flex: 1, minWidth: 110 }} />
          <CheckPanel k="battery" style={{ flex: 1, minWidth: 150 }} />
          <CheckPanel k="rearWing" style={{ flex: 1, minWidth: 110 }} />
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, flexWrap: 'wrap', alignItems: 'flex-start' }]}>
          <CheckPanel k="armBrace" style={{ flex: 1, minWidth: 110 }} />
          <CheckPanel k="ackermann" style={{ flex: 1, minWidth: 110 }} />
          <CheckPanel k="frontSpoiler" style={{ flex: 1, minWidth: 150 }} />
        </View>
        <View style={[p.row, { gap: 6, marginTop: 6, alignItems: 'flex-end' }]}>
          <Box k="steeringAngle" /><Box k="frontWidthShim" /><Box k="rearWidthShim" />
        </View>
        <View style={[p.mini, { marginTop: 8 }]}>
          <View style={p.cellTop}><Text style={[p.cellText, { textAlign: 'center' }]}>{t('POSITION AILERON ARRIÈRE', 'REAR WING POSITION', 'POSICIÓN ALERÓN TRASERO')}</Text></View>
          <View style={[p.row, { justifyContent: 'space-between', padding: 6, paddingBottom: 0 }]}>
            {F.rearWingPos.opts!.map(([o]) => (
              <View key={o} style={{ alignItems: 'center', gap: 4 }}>
                <View style={[p.ring, { width: 16, height: 16 }]} />
                <Opt k="rearWingPos" opt={o} vertical />
              </View>
            ))}
          </View>
        </View>
        <FrontRear />
      </Panel>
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
              <SheetCtx.Provider value={{ v: values, set, lang }}>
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
  optText: { color: INK, fontSize: 9, fontWeight: '700' },
  check: { borderWidth: 1.5, borderColor: INK, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  ring: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: INK, backgroundColor: '#fff' },
  treat: { width: '86%', height: 60, borderWidth: 1, borderColor: INK, backgroundColor: '#fff', marginTop: 4, justifyContent: 'center' },
  reset: { borderWidth: 1.5, borderColor: INK, backgroundColor: CELL, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 3 },
  resetText: { color: INK, fontSize: 12, fontWeight: '900', fontStyle: 'italic' },
});
