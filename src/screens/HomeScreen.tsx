import { ReactNode, useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Brand, Gap, IconName, PrimaryButton } from '../components/ui';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useLang } from '../lib/i18n';
import { useToast } from '../components/Toast';
import { C, accentGradient } from '../theme';

type Tab = 'home' | 'garage' | 'races' | 'explore';
const TABS: { key: Tab; icon: IconName; fr: string; en: string; es: string }[] = [
  { key: 'home', icon: 'home', fr: 'Accueil', en: 'Home', es: 'Inicio' },
  { key: 'garage', icon: 'directions-car', fr: 'Garage', en: 'Garage', es: 'Garaje' },
  { key: 'races', icon: 'flag', fr: 'Courses', en: 'Races', es: 'Carreras' },
  { key: 'explore', icon: 'explore', fr: 'Explorer', en: 'Explore', es: 'Explorar' },
];

// ---- Nav · 01 Accueil -------------------------------------------------------
export function HomeScreen(p: { userName: string | null; onLogin: () => void; onLogout: () => void; tab: Tab; onTab: (t: Tab) => void }) {
  const { t } = useLang();
  const signedIn = p.userName != null;
  return (
    <View style={{ flex: 1 }}>
      <View style={[st.row, { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }]}>
        <Brand />
        <View style={{ flex: 1 }} />
        <LanguageSwitch />
        <Pressable
          onPress={signedIn ? p.onLogout : p.onLogin}
          style={st.roundBtn}
          accessibilityLabel={signedIn ? t('Se déconnecter', 'Sign out', 'Cerrar sesión') : t('Se connecter', 'Sign in', 'Iniciar sesión')}
        >
          <MaterialIcons name={signedIn ? 'logout' : 'login'} size={18} color={C.textSecondary} />
        </Pressable>
      </View>
      <View style={{ flex: 1 }}>{p.tab === 'home' ? <HomeFeed userName={p.userName} /> : <ComingSoon tab={p.tab} />}</View>
      <BottomNav tab={p.tab} onTab={p.onTab} />
    </View>
  );
}

export type { Tab as HomeTab };

function HomeFeed({ userName }: { userName: string | null }) {
  const { t } = useLang();
  const toast = useToast();
  const soon = (what: string) => toast(t(`${what} : bientôt disponible`, `${what}: coming soon`, `${what}: disponible pronto`));

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
      <Gap h={8} />
      {!!userName && (
        <Text style={{ color: C.accent, fontSize: 14, fontWeight: '600', marginBottom: 2 }}>
          {t(`Bonjour, ${userName}`, `Hello, ${userName}`, `Hola, ${userName}`)}
        </Text>
      )}
      <Text style={{ color: C.text, fontSize: 28, fontWeight: '700' }}>{t('Chaque tour compte.', 'Every lap counts.', 'Cada vuelta cuenta.')}</Text>
      <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 4 }}>
        {t('La technologie au service de votre passion RC', 'Technology serving your RC passion', 'La tecnología al servicio de tu pasión RC')}
      </Text>
      <Gap h={18} />

      {/* Découvrir */}
      <Card>
        <Overline>{t('DÉCOUVRIR RCVEKTOR', 'DISCOVER RCVEKTOR', 'DESCUBRE RCVEKTOR')}</Overline>
        <Text style={{ color: C.text, fontSize: 21, fontWeight: '700', lineHeight: 26, marginTop: 8 }}>
          {t("La passion RC, de la piste à l'atelier.", 'RC passion, from the track to the workshop.', 'La pasión RC, de la pista al taller.')}
        </Text>
        <Gap h={14} />
        <Pressable onPress={() => soon(t('Rubriques', 'Sections', 'Secciones'))}>
          <LinearGradient colors={accentGradient} style={st.pill}>
            <Text style={{ color: C.onAccent, fontSize: 13, fontWeight: '700' }}>{t('Explorer toutes les rubriques', 'Explore all sections', 'Explorar todas las secciones')}</Text>
            <MaterialIcons name="arrow-forward" size={16} color={C.onAccent} style={{ marginLeft: 6 }} />
          </LinearGradient>
        </Pressable>
      </Card>

      {/* Mon garage */}
      <Card>
        <View style={st.row}>
          <Overline>{t('MON GARAGE', 'MY GARAGE', 'MI GARAJE')}</Overline>
          <View style={{ flex: 1 }} />
          <LinkText label={t('V8 électrique', 'Electric V8', 'V8 eléctrico')} onPress={() => soon(t('Garage', 'Garage', 'Garaje'))} />
        </View>
        <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', marginTop: 4, marginBottom: 10 }}>RC8B4e</Text>
        <CarPhoto />
      </Card>

      {/* Performances */}
      <Card>
        <View style={st.row}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{t('Vos performances', 'Your performance', 'Tu rendimiento')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ color: C.textMuted, fontSize: 12 }}>{t('22 nov.', 'Nov 22', '22 nov.')}</Text>
        </View>
        <Gap h={12} />
        <View style={st.row}>
          <Stat label={t('Meilleur tour', 'Best lap', 'Mejor vuelta')} value={t('32,48 s', '32.48 s', '32,48 s')} delta={t('−0,62 s', '−0.62 s', '−0,62 s')} up={false} />
          <Stat label={t('Régularité', 'Consistency', 'Regularidad')} value={t('96,2 %', '96.2 %', '96,2 %')} delta={t('+0,8 %', '+0.8 %', '+0,8 %')} up />
          <Stat label={t('Indice pilote', 'Driver rating', 'Índice piloto')} value={t('1 248', '1,248', '1248')} delta="+12 pts" up />
        </View>
        <Gap h={10} />
        <Sparkline values={[34.1, 33.6, 33.9, 33.2, 33.5, 32.9, 33.3, 32.8, 33.1, 32.6, 32.9, 32.48]} height={56} />
        <Gap h={8} />
        <View style={st.row}>
          <Text style={{ color: C.textMuted, fontSize: 11 }}>{t('Saint-Priest · 24 tours', 'Saint-Priest · 24 laps', 'Saint-Priest · 24 vueltas')}</Text>
          <View style={{ flex: 1 }} />
          <LinkText label={t('Analyse', 'Analysis', 'Análisis')} onPress={() => soon(t('Analyse', 'Analysis', 'Análisis'))} />
        </View>
      </Card>

      {/* Prochaine course */}
      <Card accentEdge>
        <View style={st.row}>
          <Overline>{t('PROCHAINE COURSE', 'NEXT RACE', 'PRÓXIMA CARRERA')}</Overline>
          <View style={{ flex: 1 }} />
          <Text style={{ color: C.accent, fontSize: 12, fontWeight: '700' }}>{t('J – 12', 'D – 12', 'D – 12')}</Text>
        </View>
        <Text style={{ color: C.text, fontSize: 19, fontWeight: '700', marginTop: 6, marginBottom: 4 }}>{t('Grand Prix de Lyon', 'Lyon Grand Prix', 'Gran Premio de Lyon')}</Text>
        <View style={st.row}>
          <Text style={{ color: C.textSecondary, fontSize: 12 }}>{t('06 déc. · Série 3 · 09:30', 'Dec 06 · Heat 3 · 09:30', '06 dic. · Serie 3 · 09:30')}</Text>
          <View style={{ flex: 1 }} />
          <LinkText label={t('Planning', 'Schedule', 'Horario')} onPress={() => soon(t('Planning', 'Schedule', 'Horario'))} />
        </View>
      </Card>

      <Gap h={4} />
      <PrimaryButton label={t('Nouvelle session', 'New session', 'Nueva sesión')} icon="add" onPress={() => soon(t('Nouvelle session', 'New session', 'Nueva sesión'))} />
      <Gap h={10} />
      <View style={[st.row, { gap: 10 }]}>
        <SmallButton label={t('Comparer les pilotes', 'Compare drivers', 'Comparar pilotos')} onPress={() => soon(t('Comparer les pilotes', 'Compare drivers', 'Comparar pilotos'))} />
        <SmallButton label={t('Export CSV', 'Export CSV', 'Exportar CSV')} trailing="download" onPress={() => soon(t('Export CSV', 'Export CSV', 'Exportar CSV'))} />
      </View>
      <Gap h={10} />
      <View style={[st.row, { gap: 10 }]}>
        <SmallButton label="Instagram" leading="photo-camera" onPress={() => soon('Instagram')} />
        <SmallButton label="YouTube" leading="smart-display" onPress={() => soon('YouTube')} />
      </View>
    </ScrollView>
  );
}

// ---- Building blocks --------------------------------------------------------
/** Studio photo of the car, with its edges faded into the card background. */
function CarPhoto() {
  const fade = (dir: 'h' | 'v', reverse: boolean) => (
    <LinearGradient
      pointerEvents="none"
      colors={reverse ? ['transparent', C.surface] : [C.surface, 'transparent']}
      start={{ x: 0, y: 0 }}
      end={dir === 'h' ? { x: 1, y: 0 } : { x: 0, y: 1 }}
      style={[
        { position: 'absolute' },
        dir === 'h'
          ? { top: 0, bottom: 0, width: '14%', [reverse ? 'right' : 'left']: 0 }
          : { left: 0, right: 0, height: '20%', [reverse ? 'bottom' : 'top']: 0 },
      ]}
    />
  );
  return (
    <View style={{ width: '100%', aspectRatio: 552 / 241, overflow: 'hidden' }}>
      <Image source={require('../../assets/car.png')} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="Buggy RC8B4e" />
      {fade('h', false)}
      {fade('h', true)}
      {fade('v', false)}
      {fade('v', true)}
    </View>
  );
}

function Card({ children, accentEdge }: { children: ReactNode; accentEdge?: boolean }) {
  return <View style={[st.card, accentEdge && { borderColor: 'rgba(227,6,19,0.45)' }]}>{children}</View>;
}

const Overline = ({ children }: { children: string }) => (
  <Text style={{ color: C.accent, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 }}>{children}</Text>
);

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.row} hitSlop={8}>
      <Text style={{ color: C.textSecondary, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <MaterialIcons name="north-east" size={13} color={C.accent} style={{ marginLeft: 3 }} />
    </Pressable>
  );
}

function SmallButton(p: { label: string; leading?: IconName; trailing?: IconName; onPress: () => void }) {
  return (
    <Pressable onPress={p.onPress} style={({ pressed }) => [st.small, pressed && { backgroundColor: C.surfaceHi }]}>
      {p.leading && <MaterialIcons name={p.leading} size={17} color={C.text} style={{ marginRight: 7 }} />}
      <Text numberOfLines={1} style={{ color: C.text, fontSize: 12, fontWeight: '600', flexShrink: 1 }}>{p.label}</Text>
      {p.trailing && <MaterialIcons name={p.trailing} size={15} color={C.textSecondary} style={{ marginLeft: 6 }} />}
    </Pressable>
  );
}

function Stat(p: { label: string; value: string; delta: string; up: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: C.textMuted, fontSize: 11 }}>{p.label}</Text>
      <Text style={{ color: C.text, fontSize: 19, fontWeight: '700', marginTop: 2 }}>{p.value}</Text>
      <View style={st.row}>
        <MaterialIcons name={p.up ? 'north-east' : 'south-east'} size={11} color={C.positive} />
        <Text style={{ color: C.positive, fontSize: 11, fontWeight: '600', marginLeft: 2 }}>{p.delta}</Text>
      </View>
    </View>
  );
}

/** Lap-time trend: lower is better, so the line rises as times improve. */
function Sparkline({ values, height }: { values: number[]; height: number }) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const min = Math.min(...values), max = Math.max(...values);
  const pad = 5; // room for the end dot
  const stepX = (width - pad * 2) / (values.length - 1);
  const pt = (i: number) => [pad + i * stepX, height * ((values[i] - min) / (max - min)) * 0.85 + height * 0.05] as const;
  const line = values.map((_, i) => `${i ? 'L' : 'M'}${pt(i)[0]},${pt(i)[1]}`).join(' ');
  const [lx, ly] = pt(values.length - 1);
  return (
    <View style={{ height }} onLayout={onLayout}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <SvgGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.accent} stopOpacity={0.35} />
              <Stop offset="1" stopColor={C.accent} stopOpacity={0} />
            </SvgGradient>
          </Defs>
          <Path d={`${line} L${width - pad},${height} L${pad},${height} Z`} fill="url(#fill)" />
          <Path d={line} stroke={C.accent} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={lx} cy={ly} r={4} fill="#fff" />
          <Circle cx={lx} cy={ly} r={2.5} fill={C.accent} />
        </Svg>
      )}
    </View>
  );
}

function BottomNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const { t } = useLang();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg, flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 8 }}>
      {TABS.map((x) => {
        const on = x.key === tab;
        const label = t(x.fr, x.en, x.es);
        return (
          <Pressable key={x.key} onPress={() => onTab(x.key)} style={{ flex: 1, alignItems: 'center' }} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <View style={[st.navIcon, on && { backgroundColor: 'rgba(227,6,19,0.18)' }]}>
              <MaterialIcons name={x.icon} size={21} color={on ? C.accent : C.textSecondary} />
            </View>
            <Text style={{ marginTop: 3, fontSize: 11, color: on ? C.text : C.textSecondary, fontWeight: on ? '600' : '400' }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ComingSoon({ tab }: { tab: Tab }) {
  const { t } = useLang();
  const x = TABS.find((y) => y.key === tab)!;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <View style={st.soonIcon}>
        <MaterialIcons name={x.icon} size={28} color={C.accent} />
      </View>
      <Text style={{ color: C.text, fontSize: 20, fontWeight: '700', marginTop: 14 }}>{t(x.fr, x.en, x.es)}</Text>
      <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 4 }}>{t('Cette rubrique arrive bientôt.', 'This section is coming soon.', 'Esta sección llegará pronto.')}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  roundBtn: {
    width: 34, height: 34, borderRadius: 17, marginLeft: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  card: { marginBottom: 12, padding: 16, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  pill: { height: 42, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  small: {
    flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  navIcon: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  soonIcon: {
    width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
});
