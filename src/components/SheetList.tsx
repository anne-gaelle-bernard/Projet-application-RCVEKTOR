import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Card } from './cards';
import { useLang } from '../lib/i18n';
import { Sheet, SetupValues } from '../lib/setupSheet';
import { C } from '../theme';

type Props = {
  sheets: Sheet[] | null;
  total: number;
  filled: (v: SetupValues) => number;
  defaultName: string;
  onOpen: (id: string) => void;
  onCreate: (name: string) => void;
  onDuplicate: (sheet: Sheet) => void;
  onDelete: (sheet: Sheet) => void;
};

/** The car's named setup sheets: open, create, duplicate or delete one. */
export function SheetList(p: Props) {
  const { t, lang } = useLang();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const locale = lang === 'EN' ? 'en-GB' : lang === 'ES' ? 'es-ES' : 'fr-FR';
  const date = (ms: number) =>
    ms ? new Date(ms).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }) : '';

  const create = () => {
    p.onCreate(newName.trim() || p.defaultName);
    setCreating(false);
    setNewName('');
  };

  // First tap asks, second tap within 3 s deletes.
  const askDelete = (s: Sheet) => {
    if (timer.current) clearTimeout(timer.current);
    if (confirmId === s.id) {
      setConfirmId(null);
      p.onDelete(s);
      return;
    }
    setConfirmId(s.id);
    timer.current = setTimeout(() => setConfirmId(null), 3000);
  };

  const summary = (v: SetupValues) =>
    [
      v.race,
      v.track,
      v.camber && `${t('Carrossage', 'Camber', 'Caída')} ${v.camber}°`,
      v.caster && `${t('Chasse', 'Caster', 'Avance')} ${v.caster}°`,
    ].filter(Boolean).join(' · ');

  const count = p.sheets?.length ?? 0;
  // Search in the name, the date and every value typed on the sheet (track, race, comments…).
  const words = fold(query).split(/\s+/).filter(Boolean);
  const shown = (p.sheets ?? []).filter((s) => {
    if (!words.length) return true;
    const hay = fold([s.name, date(s.updatedAt), ...Object.values(s.values)].join(' '));
    return words.every((w) => hay.includes(w));
  });
  return (
    <Card>
      <View style={st.row}>
        <View style={{ flex: 1 }}>
          <Text style={st.title}>{t('Mes fiches de réglages', 'My setup sheets', 'Mis fichas de reglajes')}</Text>
          <Text style={st.sub}>
            {count === 0
              ? t('Aucune fiche pour le moment', 'No sheet yet', 'Aún no hay fichas')
              : count === 1
                ? t('1 fiche enregistrée', '1 saved sheet', '1 ficha guardada')
                : t(`${count} fiches enregistrées`, `${count} saved sheets`, `${count} fichas guardadas`)}
          </Text>
        </View>
        <Pressable
          onPress={() => setCreating((open) => !open)}
          style={({ pressed }) => [st.newBtn, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel={t('Nouvelle fiche', 'New sheet', 'Nueva ficha')}
        >
          <MaterialIcons name={creating ? 'close' : 'add'} size={18} color={C.onAccent} />
          {!creating && <Text style={st.newText}>{t('Nouvelle', 'New', 'Nueva')}</Text>}
        </Pressable>
      </View>

      {creating && (
        <View style={st.createBox}>
          <Text style={st.label}>{t('Nom de la nouvelle fiche', 'Name of the new sheet', 'Nombre de la nueva ficha')}</Text>
          <View style={[st.row, { gap: 8 }]}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder={p.defaultName}
              placeholderTextColor={C.textMuted}
              selectionColor={C.accent}
              cursorColor={C.accent}
              maxLength={40}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={create}
              accessibilityLabel={t('Nom de la nouvelle fiche', 'Name of the new sheet', 'Nombre de la nueva ficha')}
              style={st.input}
            />
            <Pressable onPress={create} style={({ pressed }) => [st.createBtn, pressed && { opacity: 0.7 }]} accessibilityRole="button">
              <Text style={st.newText}>{t('Créer', 'Create', 'Crear')}</Text>
            </Pressable>
          </View>
          <Text style={[st.hint, { marginTop: 6 }]}>
            {t('Ex. : Lyon – piste sèche, Réglage pluie…', 'e.g. Lyon – dry track, Wet setup…', 'Ej.: Lyon – pista seca, Reglaje lluvia…')}
          </Text>
        </View>
      )}

      {count > 1 && (
        <View style={[st.row, st.search]}>
          <MaterialIcons name="search" size={18} color={C.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Rechercher : nom, piste, course…', 'Search: name, track, race…', 'Buscar: nombre, pista, carrera…')}
            placeholderTextColor={C.textMuted}
            selectionColor={C.accent}
            cursorColor={C.accent}
            returnKeyType="search"
            accessibilityLabel={t('Rechercher une fiche', 'Search a sheet', 'Buscar una ficha')}
            style={st.searchInput}
          />
          {!!query && (
            <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel={t('Effacer la recherche', 'Clear search', 'Borrar búsqueda')}>
              <MaterialIcons name="close" size={18} color={C.textSecondary} />
            </Pressable>
          )}
        </View>
      )}

      {count > 0 && shown.length === 0 && (
        <Text style={[st.hint, { marginTop: 12 }]}>
          {t('Aucune fiche ne correspond à la recherche.', 'No sheet matches the search.', 'Ninguna ficha coincide con la búsqueda.')}
        </Text>
      )}

      {shown.map((s) => {
        const confirming = confirmId === s.id;
        const info = [date(s.updatedAt), `${p.filled(s.values)}/${p.total} ${t('champs', 'fields', 'campos')}`, summary(s.values)].filter(Boolean).join(' · ');
        return (
          <View key={s.id} style={[st.row, st.sheetRow]}>
            <Pressable style={{ flex: 1, paddingVertical: 10 }} onPress={() => p.onOpen(s.id)} accessibilityRole="button" accessibilityLabel={s.name}>
              <Text style={st.name} numberOfLines={1}>{s.name || t('Fiche sans nom', 'Untitled sheet', 'Ficha sin nombre')}</Text>
              <Text style={st.hint} numberOfLines={1}>{info}</Text>
            </Pressable>
            <Pressable onPress={() => p.onDuplicate(s)} hitSlop={6} style={st.iconBtn} accessibilityLabel={t('Dupliquer', 'Duplicate', 'Duplicar')}>
              <MaterialIcons name="content-copy" size={18} color={C.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => askDelete(s)}
              hitSlop={6}
              style={[st.iconBtn, confirming && st.deleteOn]}
              accessibilityLabel={confirming ? t('Confirmer la suppression', 'Confirm delete', 'Confirmar borrado') : t('Supprimer', 'Delete', 'Eliminar')}
            >
              {confirming
                ? <Text style={{ color: C.onAccent, fontSize: 11, fontWeight: '700' }}>{t('Supprimer ?', 'Delete?', '¿Borrar?')}</Text>
                : <MaterialIcons name="delete-outline" size={19} color={C.textSecondary} />}
            </Pressable>
          </View>
        );
      })}

      {count === 0 && !creating && (
        <Pressable onPress={() => p.onCreate(p.defaultName)} style={{ marginTop: 10 }}>
          <Text style={{ color: C.accentBright, fontSize: 13, fontWeight: '600' }}>
            {t('Remplir ma première fiche', 'Fill in my first sheet', 'Rellenar mi primera ficha')}
          </Text>
        </Pressable>
      )}
    </Card>
  );
}

/** Lower case without accents, so "piste seche" finds "Piste sèche". */
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const st = StyleSheet.create({
  search: {
    marginTop: 12, height: 42, borderRadius: 10, paddingHorizontal: 12, gap: 8,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.line,
  },
  searchInput: { flex: 1, minWidth: 0, color: C.text, fontSize: 14, paddingVertical: 0, height: '100%', outlineStyle: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { color: C.text, fontSize: 16, fontWeight: '700' },
  sub: { color: C.textSecondary, fontSize: 12, marginTop: 2 },
  newBtn: {
    flexDirection: 'row', alignItems: 'center', height: 34, paddingHorizontal: 10, borderRadius: 10, backgroundColor: C.accent, gap: 4,
  },
  newText: { color: C.onAccent, fontSize: 13, fontWeight: '700' },
  createBox: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  label: { color: C.textSecondary, fontSize: 12, marginBottom: 6 },
  input: {
    flex: 1, minWidth: 0, height: 42, borderRadius: 10, paddingHorizontal: 12, color: C.text, fontSize: 14,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, outlineStyle: 'none',
  } as object,
  createBtn: { height: 42, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.accent },
  hint: { color: C.textMuted, fontSize: 12, marginTop: 2 },
  sheetRow: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 10, gap: 6 },
  name: { color: C.text, fontSize: 15, fontWeight: '600' },
  iconBtn: { minWidth: 36, height: 36, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  deleteOn: { backgroundColor: C.accent },
});
