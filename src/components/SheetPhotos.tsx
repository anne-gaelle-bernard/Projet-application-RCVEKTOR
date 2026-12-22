import { useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, SmallButton } from './cards';
import { useToast } from './Toast';
import { Lang, useLang } from '../lib/i18n';
import { addSheetPhotos, removeSheetPhoto, SheetPhoto, useSheetPhotos } from '../lib/sheetPhoto';
import { C } from '../theme';

const dateOf = (at: number, lang: Lang) =>
  new Date(at).toLocaleDateString(lang === 'EN' ? 'en-GB' : lang === 'ES' ? 'es-ES' : 'fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Setup sheets of the garage: the driver photographs the paper sheet, keeps it, views it and deletes it. */
export function SheetPhotos() {
  const { t, lang } = useLang();
  const toast = useToast();
  const photos = useSheetPhotos();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<SheetPhoto | null>(null);

  async function add(from: 'library' | 'camera') {
    if (busy) return;
    setBusy(true);
    try {
      const result = await addSheetPhotos(from);
      if (result === 'denied') toast(t("Autorise l'appareil photo dans les réglages du téléphone", 'Allow the camera in your phone settings', 'Permite la cámara en los ajustes del teléfono'));
      if (result === 'saved') toast(t('Fiche de réglages enregistrée', 'Setup sheet saved', 'Ficha de reglajes guardada'));
    } catch {
      toast(t("Impossible d'enregistrer cette photo", 'Could not save this photo', 'No se pudo guardar esta foto'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: SheetPhoto) {
    try {
      await removeSheetPhoto(p.ref);
      setOpen(null);
      toast(t('Fiche supprimée', 'Sheet deleted', 'Ficha eliminada'));
    } catch {
      toast(t('Impossible de supprimer cette fiche', 'Could not delete this sheet', 'No se pudo eliminar esta ficha'));
    }
  }

  return (
    <Card>
      <View style={st.row}>
        <MaterialIcons name="description" size={18} color={C.accent} />
        <Text style={st.title}>{t('Fiches de réglages', 'Setup sheets', 'Fichas de reglajes')}</Text>
        <View style={{ flex: 1 }} />
        {photos.length > 0 && <Text style={{ color: C.textMuted, fontSize: 12 }}>{photos.length}</Text>}
      </View>
      <Text style={st.sub}>
        {t('Prends ta fiche papier en photo pour la garder avec toi.', 'Take a photo of your paper sheet to keep it with you.', 'Haz una foto de tu ficha en papel para llevarla contigo.')}
      </Text>

      <View style={[st.row, { gap: 10 }]}>
        {Platform.OS !== 'web' && (
          <SmallButton label={t('Prendre en photo', 'Take a photo', 'Hacer una foto')} leading="photo-camera" onPress={() => add('camera')} />
        )}
        <SmallButton label={t('Depuis la galerie', 'From the gallery', 'Desde la galería')} leading="photo-library" onPress={() => add('library')} />
      </View>

      {photos.length === 0 ? (
        <Text style={[st.sub, { marginTop: 14, marginBottom: 0, textAlign: 'center' }]}>
          {t('Aucune fiche pour le moment.', 'No sheet yet.', 'Ninguna ficha por ahora.')}
        </Text>
      ) : (
        <View style={st.grid}>
          {photos.map((p) => (
            <Pressable
              key={p.ref}
              onPress={() => setOpen(p)}
              style={({ pressed }) => [st.thumb, pressed && { opacity: 0.7 }]}
              accessibilityRole="imagebutton"
              accessibilityLabel={t(`Fiche du ${dateOf(p.at, lang)}`, `Sheet from ${dateOf(p.at, lang)}`, `Ficha del ${dateOf(p.at, lang)}`)}
            >
              <Image source={{ uri: p.uri }} style={st.thumbImg} resizeMode="cover" />
              <Text style={st.thumbDate}>{dateOf(p.at, lang)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <SheetViewer photo={open} onClose={() => setOpen(null)} onDelete={remove} />
    </Card>
  );
}

/** One sheet on a black screen, with a delete button that asks once more before deleting. */
function SheetViewer(p: { photo: SheetPhoto | null; onClose: () => void; onDelete: (x: SheetPhoto) => void }) {
  const { t, lang } = useLang();
  const insets = useSafeAreaInsets();
  const [confirm, setConfirm] = useState(false);
  const close = () => { setConfirm(false); p.onClose(); };
  const photo = p.photo;

  return (
    <Modal visible={!!photo} animationType="fade" transparent onRequestClose={close} statusBarTranslucent>
      <View style={st.full}>
        {photo && <Image source={{ uri: photo.uri }} style={{ width: '100%', height: '78%' }} resizeMode="contain" />}
        <Pressable onPress={close} hitSlop={10} style={[st.round, { top: insets.top + 12, right: 16 }]} accessibilityRole="button" accessibilityLabel={t('Fermer', 'Close', 'Cerrar')}>
          <MaterialIcons name="close" size={22} color={C.text} />
        </Pressable>

        <View style={[st.bottom, { bottom: insets.bottom + 20 }]}>
          {photo && <Text style={{ color: C.textSecondary, fontSize: 13, marginBottom: 12 }}>{dateOf(photo.at, lang)}</Text>}
          {confirm ? (
            <View style={[st.row, { gap: 10 }]}>
              <Pressable onPress={() => setConfirm(false)} style={[st.btn, { backgroundColor: 'rgba(255,255,255,0.12)' }]} accessibilityRole="button">
                <Text style={st.btnText}>{t('Annuler', 'Cancel', 'Cancelar')}</Text>
              </Pressable>
              <Pressable
                onPress={() => { if (photo) { setConfirm(false); p.onDelete(photo); } }}
                style={[st.btn, { backgroundColor: C.accent }]}
                accessibilityRole="button"
              >
                <MaterialIcons name="delete" size={18} color={C.onAccent} style={{ marginRight: 6 }} />
                <Text style={[st.btnText, { color: C.onAccent }]}>{t('Supprimer', 'Delete', 'Eliminar')}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setConfirm(true)} style={[st.btn, { backgroundColor: 'rgba(255,255,255,0.12)' }]} accessibilityRole="button">
              <MaterialIcons name="delete-outline" size={18} color={C.text} style={{ marginRight: 6 }} />
              <Text style={st.btnText}>{t('Supprimer cette fiche', 'Delete this sheet', 'Eliminar esta ficha')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { color: C.text, fontSize: 16, fontWeight: '700', marginLeft: 8 },
  sub: { color: C.textSecondary, fontSize: 12, marginTop: 4, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  thumb: { width: '31%', borderRadius: 10, overflow: 'hidden', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  thumbImg: { width: '100%', aspectRatio: 3 / 4 },
  thumbDate: { color: C.textSecondary, fontSize: 10, textAlign: 'center', paddingVertical: 5 },
  full: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  round: {
    position: 'absolute', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  bottom: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  btn: { height: 44, paddingHorizontal: 18, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: C.text, fontSize: 14, fontWeight: '700' },
});
