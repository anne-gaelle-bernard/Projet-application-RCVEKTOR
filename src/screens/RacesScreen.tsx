import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Card } from '../components/cards';
import { Lang, useLang } from '../lib/i18n';
import { DAY_LETTERS, daysUntil, loadRaces, MONTH_NAMES, Race as FirestoreRace, raceLine, sameDay } from '../lib/races';
import { EventKind, removeMyEvent, useMyEvents } from '../lib/events';
import { useToast } from '../components/Toast';
import { AddEventSheet } from '../components/AddEventSheet';
import { C } from '../theme';

type View3 = 'calendar' | 'live' | 'results';
/** A club race from Firestore, or one of the driver's own entries (mine). */
type Race = FirestoreRace & { kind: EventKind; mine: boolean };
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
  const [club, setClub] = useState<FirestoreRace[] | null | undefined>(undefined);
  const mine = useMyEvents();
  const races = useMemo<Race[]>(() => [
    ...(club ?? []).map((r) => ({ ...r, kind: 'race' as const, mine: false })),
    ...mine.map((e) => ({ id: e.id, name: e.name, date: new Date(e.date), heat: null, place: e.place, podium: [], kind: e.kind, mine: true })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime()), [club, mine]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => loadRaces().then(setClub).catch(() => setClub(null)), []);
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

      {club === null && (
        <View style={[st.row, st.warn]}>
          <MaterialIcons name="cloud-off" size={16} color={C.textSecondary} />
          <Text style={{ color: C.textSecondary, fontSize: 12, marginLeft: 8, flex: 1 }}>
            {t('Courses du club indisponibles. Tire vers le bas pour réessayer.', 'Club races unavailable. Pull down to try again.', 'Carreras del club no disponibles. Desliza hacia abajo para reintentar.')}
          </Text>
        </View>
      )}
      {club === undefined ? (
        <ActivityIndicator color={C.accent} style={{ marginTop: 30 }} />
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
  const [adding, setAdding] = useState(false);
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

      <Pressable onPress={() => setAdding(true)} style={({ pressed }) => [st.addBtn, pressed && { backgroundColor: C.surfaceHi }]} accessibilityRole="button">
        <MaterialIcons name="add" size={18} color={C.accent} />
        <Text style={{ color: C.text, fontSize: 13, fontWeight: '700', marginLeft: 6 }}>
          {t(`Ajouter le ${selected.getDate()} ${MONTH_NAMES.FR[selected.getMonth()].toLowerCase()}`, `Add on ${MONTH_NAMES.EN[selected.getMonth()]} ${selected.getDate()}`, `Añadir el ${selected.getDate()} de ${MONTH_NAMES.ES[selected.getMonth()].toLowerCase()}`)}
        </Text>
      </Pressable>

      {onDay.length > 0 ? (
        onDay.map((r) => <RaceCard key={r.id} race={r} />)
      ) : (
        <Text style={{ color: C.textSecondary, fontSize: 13, textAlign: 'center', marginVertical: 10 }}>
          {t('Rien de prévu ce jour-là.', 'Nothing planned that day.', 'Nada previsto ese día.')}
        </Text>
      )}
      <AddEventSheet visible={adding} day={selected} onClose={() => setAdding(false)} />

      {upcoming.length > 0 && (
        <>
          <Text style={st.section}>{t('À VENIR', 'UPCOMING', 'PRÓXIMAMENTE')}</Text>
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
  const past = useMemo(() => races.filter((r) => r.kind === 'race' && r.date <= now && !isLive(r, now)).reverse(), [races]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!past.length) return <Empty icon="emoji-events" text={t('Aucun résultat pour le moment.', 'No results yet.', 'Ningún resultado por ahora.')} />;
  return <>{past.map((r) => <RaceCard key={r.id} race={r} results />)}</>;
}

// ---- Building blocks --------------------------------------------------------------
function RaceCard({ race, live, results, onPress }: { race: Race; live?: boolean; results?: boolean; onPress?: () => void }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const days = daysUntil(race.date);
  const kindLabel = race.kind === 'practice'
    ? t('Séance', 'Practice', 'Entrenamiento')
    : race.kind === 'event' ? t('Événement', 'Event', 'Evento') : t('Course', 'Race', 'Carrera');
  const remove = () => removeMyEvent(race.id)
    .then(() => toast(t('Supprimé du calendrier', 'Removed from the calendar', 'Eliminado del calendario')))
    .catch(() => toast(t('Impossible de supprimer', 'Could not delete', 'No se pudo eliminar')));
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
      <View style={[st.row, { marginTop: 4 }]}>
        <View style={[st.kind, race.kind !== 'race' && { borderColor: C.line }]}>
          <MaterialIcons name={KIND_ICON[race.kind]} size={11} color={race.kind === 'race' ? C.accent : C.textSecondary} />
          <Text style={{ color: race.kind === 'race' ? C.accent : C.textSecondary, fontSize: 10, fontWeight: '700', marginLeft: 3 }}>{kindLabel}</Text>
        </View>
        <Text style={{ color: C.textSecondary, fontSize: 12, marginLeft: 8, flex: 1 }} numberOfLines={1}>{fullLine(race, lang)}</Text>
        {race.mine && !confirm && (
          <Pressable onPress={() => setConfirm(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Supprimer', 'Delete', 'Eliminar')}>
            <MaterialIcons name="delete-outline" size={18} color={C.textMuted} />
          </Pressable>
        )}
      </View>
      {confirm && (
        <View style={[st.row, { marginTop: 10, gap: 8, justifyContent: 'flex-end' }]}>
          <Pressable onPress={() => setConfirm(false)} style={[st.mini, { backgroundColor: C.surfaceHi }]} accessibilityRole="button">
            <Text style={{ color: C.text, fontSize: 12, fontWeight: '700' }}>{t('Annuler', 'Cancel', 'Cancelar')}</Text>
          </Pressable>
          <Pressable onPress={remove} style={[st.mini, { backgroundColor: C.accent }]} accessibilityRole="button">
            <Text style={{ color: C.onAccent, fontSize: 12, fontWeight: '700' }}>{t('Supprimer', 'Delete', 'Eliminar')}</Text>
          </Pressable>
        </View>
      )}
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

const KIND_ICON = { race: 'flag', practice: 'timer', event: 'event' } as const;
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
  warn: { padding: 10, borderRadius: 10, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, marginBottom: 12 },
  addBtn: {
    height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(227,6,19,0.55)',
  },
  kind: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(227,6,19,0.45)' },
  mini: { height: 32, paddingHorizontal: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
});
