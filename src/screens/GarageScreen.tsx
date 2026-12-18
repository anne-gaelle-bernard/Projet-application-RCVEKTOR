import { useCallback, useEffect, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CarPhoto, Overline, SmallButton } from '../components/cards';
import { Gap, IconName, PrimaryButton } from '../components/ui';
import { useToast } from '../components/Toast';
import { RatioCalculator } from '../components/RatioCalculator';
import { useLang } from '../lib/i18n';
import { loadSetup, SetupValues } from '../lib/setupSheet';
import { CAR, pickCarPhoto, resetCarPhoto, useCarPhoto } from '../lib/carPhoto';
import { SetupSheetScreen } from './SetupSheetScreen';
import { C } from '../theme';

// ---- Nav · 02 Garage --------------------------------------------------------
export function GarageScreen() {
  const { t } = useLang();
  const toast = useToast();
  const [fullscreen, setFullscreen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [setup, setSetup] = useState<SetupValues>({});
  const ownPhoto = useCarPhoto();
  const [photoMenu, setPhotoMenu] = useState(false);
  const [busy, setBusy] = useState(false);

  async function changePhoto(action: 'library' | 'camera' | 'reset') {
    if (busy) return;
    setBusy(true);
    try {
      if (action === 'reset') {
        await resetCarPhoto();
        toast(t("Photo d'origine remise", 'Original photo restored', 'Foto original restaurada'));
        setPhotoMenu(false);
        return;
      }
      const result = await pickCarPhoto(action);
      if (result === 'denied') toast(t("Autorise l'appareil photo dans les réglages du téléphone", 'Allow the camera in your phone settings', 'Permite la cámara en los ajustes del teléfono'));
      if (result === 'saved') {
        toast(t('Photo de la voiture enregistrée', 'Car photo saved', 'Foto del coche guardada'));
        setPhotoMenu(false);
      }
    } catch {
      toast(t("Impossible d'ajouter cette photo", 'Could not add this photo', 'No se pudo añadir esta foto'));
    } finally {
      setBusy(false);
    }
  }
  const refresh = useCallback(() => { loadSetup(CAR).then(setSetup).catch(() => {}); }, []);
  useEffect(refresh, [refresh]);

  // One-line summary of the saved sheet for the Setup card.
  const summary = [
    setup.camber && `${t('Carrossage', 'Camber', 'Caída')} ${setup.camber}°`,
    setup.caster && `${t('Chasse', 'Caster', 'Avance')} ${setup.caster}°`,
    setup.diff && `${t('Diff.', 'Diff.', 'Dif.')} ${setup.diff}/6`,
    setup.track && setup.track,
  ].filter(Boolean).join(' · ');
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
          <MenuRow icon="photo-library" label={t('Choisir une photo', 'Choose a photo', 'Elegir una foto')} disabled={busy} onPress={() => changePhoto('library')} />
          {Platform.OS !== 'web' && (
            <MenuRow icon="photo-camera" label={t('Prendre une photo', 'Take a photo', 'Hacer una foto')} disabled={busy} onPress={() => changePhoto('camera')} />
          )}
          {!!ownPhoto && (
            <MenuRow icon="restore" label={t("Remettre la photo d'origine", 'Restore the original photo', 'Restaurar la foto original')} disabled={busy} onPress={() => changePhoto('reset')} />
          )}
        </Card>
      )}

      {/* Car */}
      <Card>
        <View style={st.row}>
          <View style={{ flex: 1 }}>
            <Overline>TEAM ASSOCIATED</Overline>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', marginTop: 4 }}>RC8B4e</Text>
          </View>
          <View style={st.scale}>
            <Text style={{ color: C.accentBright, fontSize: 12, fontWeight: '700' }}>1/8</Text>
          </View>
        </View>
        <Gap h={10} />
        <Pressable onPress={() => setFullscreen(true)}>
          <CarPhoto />
        </Pressable>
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
        <SmallButton label={t('Fiche de réglages', 'Setup sheet', 'Ficha de reglajes')} leading="edit-note" onPress={() => setSheetOpen(true)} />
        <SmallButton label={t('Ajouter un PDF', 'Add a PDF', 'Añadir un PDF')} leading="upload-file" onPress={() => soon(t('Ajouter un PDF', 'Add a PDF', 'Añadir un PDF'))} />
      </View>

      {/* Setup */}
      <Pressable onPress={() => setSheetOpen(true)}>
        <Card>
          <View style={st.row}>
            <Text style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '700' }}>Setup</Text>
            <MaterialIcons name="north-east" size={16} color={C.textSecondary} />
          </View>
          <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 8 }}>
            {summary || t('Aucun réglage enregistré pour le moment', 'No setup saved yet', 'Aún no hay reglajes guardados')}
          </Text>
          <Text style={{ color: C.accentBright, fontSize: 13, fontWeight: '600', marginTop: 8 }}>
            {summary ? t('Ouvrir ma fiche de réglages', 'Open my setup sheet', 'Abrir mi ficha de reglajes') : t('Remplir ma fiche de réglages', 'Fill in my setup sheet', 'Rellenar mi ficha de reglajes')}
          </Text>
        </Card>
      </Pressable>

      <RatioCalculator car={CAR} />

      <Gap h={4} />
      <PrimaryButton
        label={t('Trouver des pièces compatibles', 'Find compatible parts', 'Buscar piezas compatibles')}
        icon="north-east"
        iconRight
        onPress={() => soon(t('Pièces compatibles', 'Compatible parts', 'Piezas compatibles'))}
      />

      <FullscreenPhoto visible={fullscreen} onClose={() => setFullscreen(false)} />
      <SetupSheetScreen visible={sheetOpen} car={CAR} onClose={() => { setSheetOpen(false); refresh(); }} />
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

/** The car photo on a black screen; tap anywhere to close. */
function FullscreenPhoto({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const own = useCarPhoto();
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={st.fullscreen} onPress={onClose}>
        <Image source={own ? { uri: own } : require('../../assets/car.png')} style={{ width: '100%', height: '80%' }} resizeMode="contain" accessibilityLabel="Buggy RC8B4e" />
        <View style={[st.close, { top: insets.top + 12 }]}>
          <MaterialIcons name="close" size={22} color={C.text} accessibilityLabel={t('Fermer', 'Close', 'Cerrar')} />
        </View>
        <Text style={{ position: 'absolute', bottom: insets.bottom + 24, color: C.textSecondary, fontSize: 13 }}>
          Team Associated · RC8B4e
        </Text>
      </Pressable>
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
