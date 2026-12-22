import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Card } from '../components/cards';
import { Lang, useLang } from '../lib/i18n';
import { DAY_LETTERS, daysUntil, loadRaces, MONTH_NAMES, Race, raceLine, sameDay } from '../lib/races';
import { C } from '../theme';

type View3 = 'calendar' | 'live' | 'results';
/** A race counts as live from its start time and for this long after. */
const LIVE_HOURS = 8;

const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/** Monday of the week of this day. */
const weekStart = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
const isLive = (r: Race, now: Date) => r.date <= now && now.getTime() - r.date.getTime() < LIVE_HOURS * 3_600_000;

// ---- Nav · 03 Courses -------------------------------------------------------
export function RacesScreen() {
  const { t } = useLang();
  const [view, setView] = useState<View3>('calendar');
  // undefined = loading, null = could not load
  const [races, setRaces] = useState<Race[] | null | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => loadRaces().then(setRaces).catch(() => setRaces(null)), []);
  useEffect(() => { load(); }, [load]);
  const refresh = () => { setRefreshing(true); load().finally(() => setRefreshing(false)); };

  const tabs: { key: View3; label: string }[] = [
    { key: 'calendar', label: t('Calendrier', 'Calendar', 'Calendario') },
    { key: 'live', label: t('En direct', 'Live', 'En directo') },
    { key: 'results', label: t('Résultats', 'Results', 'Resultados') },
  ];

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.accent} colors={[C.accent]} />}
    >
      <Text style={{ color: C.text, fontSize: 28, fontWeight: '700', marginTop: 8 }}>{t('En piste.', 'On track.', 'En pista.')}</Text>
      <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 4 }}>
        {t('Vos événements, du départ au podium.', 'Your events, from the start to the podium.', 'Tus eventos, de la salida al podio.')}
      </Text>

      <View style={[st.row, { gap: 8, marginTop: 16, marginBottom: 14 }]} accessibilityRole="tablist">
        {tabs.map((x) => {
          const on = x.key === view;
          return (
            <Pressable
              key={x.key}
              onPress={() => setView(x.key)}
              style={({ pressed }) => [st.seg, on && st.segOn, pressed && !on && { backgroundColor: C.surfaceHi }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text style={{ color: on ? C.onAccent : C.text, fontSize: 13, fontWeight: '700' }}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {races === undefined ? (
        <ActivityIndicator color={C.accent} style={{ marginTop: 30 }} />
      ) : races === null ? (
        <Empty icon="cloud-off" text={t('Impossible de charger les courses. Tire vers le bas pour réessayer.', 'Could not load the races. Pull down to try again.', 'No se pudieron cargar las carreras. Desliza hacia abajo para reintentar.')} />
      ) : view === 'calendar' ? (
        <CalendarView races={races} />
      ) : view === 'live' ? (
        <LiveView races={races} />
      ) : (
        <ResultsView races={races} />
      )}
    </ScrollView>
  );
}

// ---- Calendrier ---------------------------------------------------------------
function CalendarView({ races }: { races: Race[] }) {
  const { t, lang } = useLang();
  const today = startOfDay(new Date());
  const [selected, setSelected] = useState(today);
  const [week, setWeek] = useState(weekStart(today));
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  // The month shown is the one most of the week falls in (its Thursday).
  const mid = days[3];

  const moveWeek = (n: number) => {
    const next = addDays(week, 7 * n);
    setWeek(next);
    setSelected(next);
  };
  const onDay = races.filter((r) => sameDay(r.date, selected));
  const upcoming = races.filter((r) => r.date >= today && !sameDay(r.date, selected)).slice(0, 5);

  return (
    <>
      <Card>
        <View style={[st.row, { marginBottom: 14 }]}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{MONTH_NAMES[lang][mid.getMonth()]} {mid.getFullYear()}</Text>
          <Pressable onPress={() => moveWeek(-1)} hitSlop={8} style={st.arrow} accessibilityRole="button" accessibilityLabel={t('Semaine précédente', 'Previous week', 'Semana anterior')}>
            <MaterialIcons name="chevron-left" size={22} color={C.textSecondary} />
          </Pressable>
          <Pressable onPress={() => moveWeek(1)} hitSlop={8} style={st.arrow} accessibilityRole="button" accessibilityLabel={t('Semaine suivante', 'Next week', 'Semana siguiente')}>
            <MaterialIcons name="chevron-right" size={22} color={C.textSecondary} />
          </Pressable>
        </View>
        <View style={st.row}>
          {days.map((d, i) => {
            const on = sameDay(d, selected);
            const isToday = sameDay(d, today);
            const hasRace = races.some((r) => sameDay(r.date, d));
            return (
              <Pressable
                key={d.toDateString()}
                onPress={() => setSelected(d)}
                style={[st.day, on && st.dayOn, !on && isToday && st.dayToday]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${d.getDate()} ${MONTH_NAMES[lang][d.getMonth()]}${hasRace ? ` · ${t('course', 'race', 'carrera')}` : ''}`}
              >
                <Text style={{ color: on ? C.onAccent : C.textSecondary, fontSize: 11 }}>{DAY_LETTERS[lang][i]}</Text>
                <Text style={{ color: on ? C.onAccent : C.text, fontSize: 17, fontWeight: '700', marginTop: 4 }}>{d.getDate()}</Text>
                <View style={[st.dot, { backgroundColor: hasRace ? (on ? C.onAccent : C.accent) : 'transparent' }]} />
              </Pressable>
            );
          })}
        </View>
      </Card>

      {onDay.length > 0 ? (
        onDay.map((r) => <RaceCard key={r.id} race={r} />)
      ) : (
        <Text style={{ color: C.textSecondary, fontSize: 13, textAlign: 'center', marginVertical: 10 }}>
          {t('Aucune course ce jour-là.', 'No race that day.', 'Ninguna carrera ese día.')}
        </Text>
      )}

      {upcoming.length > 0 && (
        <>
          <Text style={st.section}>{t('PROCHAINES COURSES', 'UPCOMING RACES', 'PRÓXIMAS CARRERAS')}</Text>
          {upcoming.map((r) => (
            <RaceCard
              key={r.id}
              race={r}
              onPress={() => { setSelected(startOfDay(r.date)); setWeek(weekStart(r.date)); }}
            />
          ))}
        </>
      )}
    </>
  );
}

// ---- En direct ------------------------------------------------------------------
function LiveView({ races }: { races: Race[] }) {
  const { t } = useLang();
  const now = new Date();
  const live = races.filter((r) => isLive(r, now));
  const next = races.find((r) => r.date > now);
  if (live.length) return <>{live.map((r) => <RaceCard key={r.id} race={r} live />)}</>;
  return (
    <>
      <Empty icon="sensors" text={t('Aucune course en direct pour le moment.', 'No race live right now.', 'Ninguna carrera en directo ahora mismo.')} />
      {next && (
        <>
          <Text style={st.section}>{t('PROCHAINE COURSE', 'NEXT RACE', 'PRÓXIMA CARRERA')}</Text>
          <RaceCard race={next} />
        </>
      )}
    </>
  );
}

// ---- Résultats ------------------------------------------------------------------
function ResultsView({ races }: { races: Race[] }) {
  const { t } = useLang();
  const now = new Date();
  const past = useMemo(() => races.filter((r) => r.date <= now && !isLive(r, now)).reverse(), [races]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!past.length) return <Empty icon="emoji-events" text={t('Aucun résultat pour le moment.', 'No results yet.', 'Ningún resultado por ahora.')} />;
  return <>{past.map((r) => <RaceCard key={r.id} race={r} results />)}</>;
}

// ---- Building blocks --------------------------------------------------------------
function RaceCard({ race, live, results, onPress }: { race: Race; live?: boolean; results?: boolean; onPress?: () => void }) {
  const { t, lang } = useLang();
  const days = daysUntil(race.date);
  const badge = live
    ? t('EN DIRECT', 'LIVE', 'EN DIRECTO')
    : results
      ? null
      : days === 0 ? t("Aujourd'hui", 'Today', 'Hoy') : days > 0 ? t(`J – ${days}`, `D – ${days}`, `D – ${days}`) : null;

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [st.raceCard, live && { borderColor: 'rgba(227,6,19,0.45)' }, pressed && { backgroundColor: C.surfaceHi }]}>
      <View style={st.row}>
        <Text style={{ color: C.text, fontSize: 16, fontWeight: '700', flex: 1 }} numberOfLines={2}>{race.name}</Text>
        {!!badge && (
          <View style={[st.row, live && st.liveBadge]}>
            {live && <View style={st.liveDot} />}
            <Text style={{ color: live ? C.onAccent : C.accent, fontSize: 12, fontWeight: '700' }}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={{ color: C.textSecondary, fontSize: 12, marginTop: 4 }}>{fullLine(race, lang)}</Text>
      {results && (
        race.podium.length ? (
          <View style={{ marginTop: 10, gap: 6 }}>
            {race.podium.slice(0, 3).map((name, i) => (
              <View key={i} style={st.row}>
                <MaterialIcons name="emoji-events" size={16} color={PODIUM[i]} />
                <Text style={{ color: C.text, fontSize: 13, marginLeft: 8 }}>{i + 1}. {name}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={{ color: C.textMuted, fontSize: 12, marginTop: 8 }}>{t('Résultats à venir', 'Results to come', 'Resultados próximamente')}</Text>
        )
      )}
    </Pressable>
  );
}

const PODIUM = ['#E8C547', C.silver, '#C98A4B'];

/** "Saint-Priest · 06 déc. · Série 3 · 09:30" */
const fullLine = (r: Race, lang: Lang) => [r.place, raceLine(r, lang)].filter(Boolean).join(' · ');

function Empty({ icon, text }: { icon: 'cloud-off' | 'sensors' | 'emoji-events'; text: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 16 }}>
      <View style={st.emptyIcon}>
        <MaterialIcons name={icon} size={26} color={C.accent} />
      </View>
      <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 12, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  seg: {
    flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  segOn: { backgroundColor: C.accent, borderColor: C.accent },
  arrow: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  day: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 6, borderRadius: 12, borderWidth: 1, borderColor: 'transparent' },
  dayOn: { backgroundColor: C.accent },
  dayToday: { borderColor: 'rgba(227,6,19,0.5)' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 5 },
  section: { color: C.accent, fontSize: 10, fontWeight: '700', letterSpacing: 0.8, marginTop: 14, marginBottom: 8 },
  raceCard: { marginBottom: 10, padding: 14, borderRadius: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  liveBadge: { backgroundColor: C.accent, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.onAccent, marginRight: 5 },
  emptyIcon: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
});
