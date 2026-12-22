import { useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CarPhoto } from '../components/cards';
import { Gap, IconName, PrimaryButton } from '../components/ui';
import { useToast } from '../components/Toast';
import { RatioCalculator } from '../components/RatioCalculator';
import { useLang } from '../lib/i18n';
import { addCarPhotos, CAR, removeCarPhoto, useCarPhotos } from '../lib/carPhoto';
import { PhotoCarousel } from '../components/PhotoCarousel';
import { SheetPhotos } from '../components/SheetPhotos';
import { C } from '../theme';

// ---- Nav · 02 Garage --------------------------------------------------------
export function GarageScreen() {
  const { t } = useLang();
  const toast = useToast();
  const [fullscreen, setFullscreen] = useState(false);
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
  const soon = (what: string) => toast(t(`${what} : bientôt disponible`, `${what}: coming soon`, `${what}: disponible pronto`));

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
      {/* Title + car photo button */}
      <View style={[st.row, { marginTop: 8, marginBottom: 16 }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 28, fontWeight: '700' }}>{t('Mon garage', 'My garage', 'Mi garaje')}</Text>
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
            <Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {t('Votre voiture · Prête pour la piste', 'Your car · Ready for the track', 'Tu coche · Listo para la pista')}
            </Text>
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
          <View style={{ flex: 1 }} />
          <Pressable style={st.row} onPress={() => setFullscreen(true)} hitSlop={8}>
            <Text style={{ color: C.textSecondary, fontSize: 12 }}>{t('Plein écran', 'Full screen', 'Pantalla completa')}</Text>
            <MaterialIcons name="north-east" size={13} color={C.textSecondary} style={{ marginLeft: 4 }} />
          </Pressable>
        </View>
      </Card>

      {/* Setup sheets: photos of the paper sheets */}
      <SheetPhotos />

      <RatioCalculator car={CAR} />

      <Gap h={4} />
      <PrimaryButton
        label={t('Trouver des pièces compatibles', 'Find compatible parts', 'Buscar piezas compatibles')}
        icon="north-east"
        iconRight
        onPress={() => soon(t('Pièces compatibles', 'Compatible parts', 'Piezas compatibles'))}
      />

      <FullscreenPhoto visible={fullscreen} index={shownIndex} onIndex={setPhotoIndex} onClose={() => setFullscreen(false)} />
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
