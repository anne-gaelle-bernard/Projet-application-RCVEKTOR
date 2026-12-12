import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Line, RadialGradient, Stop, Circle } from 'react-native-svg';
import { Brand, PrimaryButton, SecondaryButton, Gap } from '../components/ui';
import { useLang } from '../lib/i18n';
import { C } from '../theme';

export function IntroScreen(p: { onStart: () => void; onLogin: () => void; onSkip: () => void }) {
  const { t } = useLang();
  return (
    <View style={{ flex: 1, paddingHorizontal: 20 }}>
      <View style={[st.row, { paddingTop: 12, paddingBottom: 16 }]}>
        <Brand />
        <View style={{ flex: 1 }} />
        <Pressable onPress={p.onSkip} hitSlop={10}>
          <Text style={{ color: C.textSecondary, fontSize: 14, padding: 6 }}>{t('Passer', 'Skip', 'Omitir')}</Text>
        </Pressable>
      </View>

      {/* Everything centred in the free space between the header and the buttons */}
      <ScrollView contentContainerStyle={st.center} showsVerticalScrollIndicator={false}>
        <HeroLogo />
        <Gap h={22} />
        <LinearGradient colors={[C.accentDeep, C.accent, C.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.pill}>
          <Text style={st.pillText}>{t('TECHNOLOGIE RC', 'RC TECHNOLOGY', 'TECNOLOGÍA RC')}</Text>
        </LinearGradient>
        <Gap h={16} />
        <Text style={st.title}>
          {t('La technologie au service de votre ', 'Technology serving your ', 'La tecnología al servicio de tu ')}
          <Text style={{ color: C.accentBright }}>{t('passion RC', 'RC passion', 'pasión RC')}</Text>
        </Text>
        <Gap h={18} />
        <View style={st.row}>
          <LinearGradient colors={['transparent', C.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.sep} />
          <View style={st.sepDot} />
          <LinearGradient colors={[C.accent, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.sep} />
        </View>
      </ScrollView>

      <View style={[st.row, { justifyContent: 'center', paddingVertical: 14, gap: 5 }]}>
        <View style={[st.dot, { width: 18, backgroundColor: C.accent }]} />
        <View style={st.dot} />
        <View style={st.dot} />
      </View>
      <PrimaryButton label={t('COMMENCER', 'GET STARTED', 'EMPEZAR')} onPress={p.onStart} />
      <Gap h={10} />
      <SecondaryButton label={t("J'ai déjà un compte", 'I already have an account', 'Ya tengo una cuenta')} onPress={p.onLogin} />
      <Gap h={16} />
    </View>
  );
}

const SIZE = 270;
const TICKS = 56;

/** Logo with a pulsing red glow and a slowly rotating ring of ticks. */
function HeroLogo() {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1800, useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [spin, pulse]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glow = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] });
  const r = SIZE / 2;

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>
        <Svg width={SIZE} height={SIZE}>
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={C.accent} stopOpacity={0.45} />
              <Stop offset="1" stopColor={C.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={r} cy={r} r={r} fill="url(#glow)" />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
        <Svg width={SIZE} height={SIZE}>
          {Array.from({ length: TICKS }, (_, i) => {
            const a = (i * 2 * Math.PI) / TICKS;
            const cs = Math.cos(a), sn = Math.sin(a);
            return (
              <Line
                key={i}
                x1={r + cs * r * 0.84} y1={r + sn * r * 0.84}
                x2={r + cs * r * 0.96} y2={r + sn * r * 0.96}
                stroke={i % 4 === 0 ? C.silver : C.accent}
                strokeOpacity={i % 4 === 0 ? 1 : 0.85}
                strokeWidth={3} strokeLinecap="round"
              />
            );
          })}
        </Svg>
      </Animated.View>
      <Image source={require('../../assets/logo.png')} style={{ width: 200, height: 200 }} accessibilityLabel="Logo RC VEKTOR" />
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: 50, paddingHorizontal: 14, paddingVertical: 5 },
  pillText: { color: C.onAccent, fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  title: {
    color: C.text, fontSize: 28, fontWeight: '800', lineHeight: 34, textAlign: 'center', paddingHorizontal: 8,
  },
  sep: { width: 36, height: 2 },
  sepDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.silver, marginHorizontal: 8 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.textMuted },
});
