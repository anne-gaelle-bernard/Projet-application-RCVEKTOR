import { useCallback, useEffect, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CarPhoto, Overline, SmallButton } from '../components/cards';
import { Gap, IconName, PrimaryButton } from '../components/ui';
import { useToast } from '../components/Toast';
import { RatioCalculator } from '../components/RatioCalculator';
import { useLang } from '../lib/i18n';
import { loadSheets, newSheetId, saveSheets, Sheet } from '../lib/setupSheet';
import { addCarPhotos, CAR, removeCarPhoto, useCarPhotos } from '../lib/carPhoto';
import { PhotoCarousel } from '../components/PhotoCarousel';
import { SheetList } from '../components/SheetList';
import { filledCount, SetupSheetScreen, SHEET_TOTAL } from './SetupSheetScreen';
import { C } from '../theme';

// ---- Nav · 02 Garage --------------------------------------------------------
export function GarageScreen() {
  const { t } = useLang();
  const toast = useToast();
  const [fullscreen, setFullscreen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheets, setSheets] = useState<Sheet[] | null>(null);
  const photos = useCarPhotos();
  const [photoIndex, setPhotoIndex] = useState(0);
  const shownIndex = Math.min(photoIndex, Math.max(0, photos.length - 1));
  const [photoMenu, setPhotoMenu] = useState(false);
  const [busy, setBusy] = useState(false);

  async function changePhoto(action: 'library' | 'camera' | 'remove') {
    if (busy) return;
    setBusy(true);
    try {
      if (action === 'remove') {
        await removeCarPhoto(shownIndex);
        setPhotoIndex(Math.max(0, shownIndex - 1));
        toast(t('Photo supprimée', 'Photo deleted', 'Foto eliminada'));
        if (photos.length <= 1) setPhotoMenu(false);
        return;
      }
      const result = await addCarPhotos(action);
      if (result === 'denied') toast(t("Autorise l'appareil photo dans les réglages du téléphone", 'Allow the camera in your phone settings', 'Permite la cámara en los ajustes del teléfono'));
      if (result === 'saved') {
        setPhotoIndex(0);
        toast(t('Photo de la voiture enregistrée', 'Car photo saved', 'Foto del coche guardada'));
        setPhotoMenu(false);
      }
    } catch {
      toast(t("Impossible d'ajouter cette photo", 'Could not add this photo', 'No se pudo añadir esta foto'));
    } finally {
      setBusy(false);
    }
  }
  const refresh = useCallback(() => { loadSheets(CAR).then(setSheets).catch(() => setSheets([])); }, []);
  useEffect(refresh, [refresh]);

  // "Fiche 3": first number not already used by a sheet name.
  const base = t('Fiche', 'Sheet', 'Ficha');
  const names = new Set((sheets ?? []).map((s) => s.name.trim().toLowerCase()));
  let next = (sheets?.length ?? 0) + 1;
  while (names.has(`${base} ${next}`.toLowerCase())) next++;
  const defaultName = `${base} ${next}`;

  // Saves the new list, then shows it; tells the user if it could not be written at all.
  async function store(list: Sheet[]) {
    try {
      await saveSheets(CAR, list);
      setSheets(list);
      return true;
    } catch {
      toast(t("Échec de l'enregistrement", 'Could not save', 'No se pudo guardar'));
      return false;
    }
  }
  async function createSheet(name: string, values = {}) {
    const sheet: Sheet = { id: newSheetId(), name, values, updatedAt: Date.now() };
    if (await store([sheet, ...(sheets ?? [])])) setOpenId(sheet.id);
  }
  async function deleteSheet(s: Sheet) {
    if (await store((sheets ?? []).filter((x) => x.id !== s.id))) toast(t('Fiche supprimée', 'Sheet deleted', 'Ficha eliminada'));
  }
  const openLatest = () => (sheets?.length ? setOpenId(sheets[0].id) : createSheet(defaultName));

  const soon = (what: string) => toast(t(`${what} : bientôt disponible`, `${what}: coming soon`, `${what}: disponible pronto`));

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
      {/* Title + car photo button */}
      <View style={[st.row, { marginTop: 8, marginBottom: 16 }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 28, fontWeight: '700' }}>{t('Mon garage', 'My garage', 'Mi garaje')}</Text>
          <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 2 }}>
            {t('1 voiture · Prête pour la piste', '1 car · Ready for the track', '1 coche · Listo para la pista')}
          </Text>
        </View>
        <Pressable
          onPress={() => setPhotoMenu((open) => !open)}
          style={({ pressed }) => [st.addBtn, pressed && { backgroundColor: C.surfaceHi }]}
          accessibilityRole="button"
          accessibilityState={{ expanded: photoMenu }}
          accessibilityLabel={t('Photo de la voiture', 'Car photo', 'Foto del coche')}
        >
          <MaterialIcons name={photoMenu ? 'close' : 'add'} size={22} color={C.text} />
        </Pressable>
      </View>

      {photoMenu && (
        <Card>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 6 }}>{t('Photo de ma voiture', 'Photo of my car', 'Foto de mi coche')}</Text>
          <MenuRow icon="photo-library" label={t('Ajouter des photos', 'Add photos', 'Añadir fotos')} disabled={busy} onPress={() => changePhoto('library')} />
          {Platform.OS !== 'web' && (
            <MenuRow icon="photo-camera" label={t('Prendre une photo', 'Take a photo', 'Hacer una foto')} disabled={busy} onPress={() => changePhoto('camera')} />
          )}
          {photos.length > 0 && (
            <MenuRow
              icon="delete-outline"
              label={photos.length > 1
                ? t(`Supprimer la photo affichée (${shownIndex + 1}/${photos.length})`, `Delete the photo shown (${shownIndex + 1}/${photos.length})`, `Eliminar la foto mostrada (${shownIndex + 1}/${photos.length})`)
                : t('Supprimer ma photo', 'Delete my photo', 'Eliminar mi foto')}
              disabled={busy}
              onPress={() => changePhoto('remove')}
            />
          )}
        </Card>
      )}

      {/* Car */}
      <Card>
        <View style={st.row}>
          <View style={{ flex: 1 }}>
            <Overline>{t('TEAM ASSOCIATED · ÉCHELLE 1/8', 'TEAM ASSOCIATED · 1/8 SCALE', 'TEAM ASSOCIATED · ESCALA 1/8')}</Overline>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', marginTop: 4 }}>RC8B4e</Text>
          </View>
          {photos.length > 0 && (
            <View
              style={[st.row, st.scale]}
              accessibilityLabel={t(`Photo ${shownIndex + 1} sur ${photos.length}`, `Photo ${shownIndex + 1} of ${photos.length}`, `Foto ${shownIndex + 1} de ${photos.length}`)}
            >
              <MaterialIcons name="photo-library" size={13} color={C.accentBright} style={{ marginRight: 5 }} />
              <Text style={{ color: C.accentBright, fontSize: 12, fontWeight: '700' }}>{shownIndex + 1}/{photos.length}</Text>
            </View>
          )}
        </View>
        <Gap h={10} />
        {photos.length > 0
          ? <PhotoCarousel uris={photos} index={shownIndex} onIndex={setPhotoIndex} onPress={() => setFullscreen(true)} />
          : (
            <Pressable onPress={() => setFullscreen(true)}>
              <CarPhoto />
            </Pressable>
          )}
        <View style={[st.row, st.cardFooter]}>
          <Pressable style={st.row} onPress={() => soon(t('Vue 360°', '360° view', 'Vista 360°'))} hitSlop={8}>
            <MaterialIcons name="360" size={16} color={C.accent} />
            <Text style={{ color: C.accentBright, fontSize: 13, fontWeight: '600', marginLeft: 6 }}>{t('Vue 360°', '360° view', 'Vista 360°')}</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable style={st.row} onPress={() => setFullscreen(true)} hitSlop={8}>
            <Text style={{ color: C.textSecondary, fontSize: 12 }}>{t('Plein écran', 'Full screen', 'Pantalla completa')}</Text>
            <MaterialIcons name="north-east" size={13} color={C.textSecondary} style={{ marginLeft: 4 }} />
          </Pressable>
        </View>
      </Card>

      {/* PDF */}
      <View style={[st.row, { gap: 10, marginBottom: 12 }]}>
        <SmallButton label={t('Fiche de réglages', 'Setup sheet', 'Ficha de reglajes')} leading="edit-note" onPress={openLatest} />
        <SmallButton label={t('Ajouter un PDF', 'Add a PDF', 'Añadir un PDF')} leading="upload-file" onPress={() => soon(t('Ajouter un PDF', 'Add a PDF', 'Añadir un PDF'))} />
      </View>

      {/* Setup sheets: list, search, create, delete */}
      <SheetList
        sheets={sheets}
        total={SHEET_TOTAL}
        filled={filledCount}
        defaultName={defaultName}
        onOpen={setOpenId}
        onCreate={(name) => createSheet(name)}
        onDelete={deleteSheet}
      />

      <RatioCalculator car={CAR} />

      <Gap h={4} />
      <PrimaryButton
        label={t('Trouver des pièces compatibles', 'Find compatible parts', 'Buscar piezas compatibles')}
        icon="north-east"
        iconRight
        onPress={() => soon(t('Pièces compatibles', 'Compatible parts', 'Piezas compatibles'))}
      />

      <FullscreenPhoto visible={fullscreen} index={shownIndex} onIndex={setPhotoIndex} onClose={() => setFullscreen(false)} />
      <SetupSheetScreen visible={openId !== null} car={CAR} sheetId={openId} onClose={() => { setOpenId(null); refresh(); }} />
    </ScrollView>
  );
}

function MenuRow(p: { icon: IconName; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={p.onPress} disabled={p.disabled} accessibilityRole="button" style={({ pressed }) => [st.row, st.menuRow, (pressed || p.disabled) && { opacity: 0.5 }]}>
      <MaterialIcons name={p.icon} size={20} color={C.accent} />
      <Text style={{ color: C.text, fontSize: 14, fontWeight: '600', marginLeft: 12 }}>{p.label}</Text>
    </Pressable>
  );
}

/** The car photos on a black screen: swipe between them, tap the cross to close. */
function FullscreenPhoto(p: { visible: boolean; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const photos = useCarPhotos();
  return (
    <Modal visible={p.visible} animationType="fade" transparent onRequestClose={p.onClose} statusBarTranslucent>
      <View style={st.fullscreen}>
        {photos.length > 0
          ? (
            <View style={{ width: '100%', height: '80%' }}>
              <PhotoCarousel mode="full" uris={photos} index={p.index} onIndex={p.onIndex} />
            </View>
          )
          : (
            <Pressable style={{ width: '100%', height: '80%' }} onPress={p.onClose}>
              <Image source={require('../../assets/car.png')} style={{ width: '100%', height: '100%' }} resizeMode="contain" accessibilityLabel="Buggy RC8B4e" />
            </Pressable>
          )}
        <Pressable onPress={p.onClose} hitSlop={10} style={[st.close, { top: insets.top + 12 }]} accessibilityRole="button" accessibilityLabel={t('Fermer', 'Close', 'Cerrar')}>
          <MaterialIcons name="close" size={22} color={C.text} />
        </Pressable>
        <Text style={{ position: 'absolute', bottom: insets.bottom + 24, color: C.textSecondary, fontSize: 13 }}>
          Team Associated · RC8B4e{photos.length > 1 ? `  ·  ${p.index + 1}/${photos.length}` : ''}
        </Text>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  addBtn: {
    width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  menuRow: { minHeight: 46, borderTopWidth: 1, borderTopColor: C.line },
  scale: {
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8,
    backgroundColor: 'rgba(227,6,19,0.15)', borderWidth: 1, borderColor: 'rgba(227,6,19,0.4)',
  },
  cardFooter: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, marginTop: 4 },
  fullscreen: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  close: {
    position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
});
