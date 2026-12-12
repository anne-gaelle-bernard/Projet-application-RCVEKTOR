import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { BackHeader, FieldLabel, Gap, InputField, PrimaryButton, SecondaryButton } from '../components/ui';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useToast } from '../components/Toast';
import { Auth, authMessage } from '../lib/auth';
import { useLang } from '../lib/i18n';
import { Profile } from '../lib/profile';
import { C, accentGradient } from '../theme';

// ---- Mon compte -------------------------------------------------------------
export function ProfileScreen(p: {
  profile: Profile;
  verified: boolean;
  onBack: () => void;
  onSaveName: (name: string) => Promise<void>;
  onLogout: () => void;
}) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [name, setName] = useState(p.profile.name);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const locale = lang === 'EN' ? 'en-GB' : lang === 'ES' ? 'es-ES' : 'fr-FR';
  const since = p.profile.createdAt?.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) ?? '—';
  const changed = name.trim() !== '' && name.trim() !== p.profile.name;

  async function save() {
    if (!name.trim()) return toast(t('Choisissez un nom de pilote', 'Choose a driver name', 'Elige un nombre de piloto'));
    setSaving(true);
    try {
      await p.onSaveName(name.trim());
      toast(t('Profil enregistré', 'Profile saved', 'Perfil guardado'));
    } catch (e) {
      toast(authMessage(e, lang));
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    if (sending) return;
    setSending(true);
    try {
      await Auth.sendPasswordReset(p.profile.email, lang);
      toast(t(`Lien envoyé à ${p.profile.email}`, `Link sent to ${p.profile.email}`, `Enlace enviado a ${p.profile.email}`));
    } catch (e) {
      toast(authMessage(e, lang));
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={{ flex: 1, paddingHorizontal: 20 }}>
      <BackHeader onBack={p.onBack} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Identity */}
        <View style={{ alignItems: 'center' }}>
          <LinearGradient colors={accentGradient} style={st.avatar}>
            <Text style={st.avatarText}>{(p.profile.name || '?').slice(0, 1).toUpperCase()}</Text>
          </LinearGradient>
          <Text style={st.name}>{p.profile.name}</Text>
          <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 2 }}>{p.profile.email}</Text>
        </View>
        <Gap h={22} />

        {/* Account information */}
        <Section title={t('INFORMATIONS DU COMPTE', 'ACCOUNT INFORMATION', 'INFORMACIÓN DE LA CUENTA')}>
          <Row icon="mail-outline" label={t('E-mail', 'Email', 'Correo')} value={p.profile.email} />
          <Row
            icon={p.verified ? 'verified' : 'error-outline'}
            label={t('Statut', 'Status', 'Estado')}
            value={p.verified ? t('E-mail validé', 'Email confirmed', 'Correo confirmado') : t('E-mail non validé', 'Email not confirmed', 'Correo no confirmado')}
            valueColor={p.verified ? C.positive : C.accentBright}
          />
          <Row icon="event" label={t('Membre depuis', 'Member since', 'Miembro desde')} value={since} last />
        </Section>

        {/* Driver profile */}
        <Section title={t('PROFIL PILOTE', 'DRIVER PROFILE', 'PERFIL DE PILOTO')}>
          <FieldLabel>{t('Nom du pilote', 'Driver name', 'Nombre del piloto')}</FieldLabel>
          <InputField value={name} onChange={setName} placeholder="Max_RC8" icon="person-outline" />
          {changed && (
            <>
              <Gap h={12} />
              <PrimaryButton label={t('ENREGISTRER', 'SAVE', 'GUARDAR')} loading={saving} onPress={save} height={44} />
            </>
          )}
          <Gap h={16} />
          <FieldLabel>{t('Langue de l’application', 'App language', 'Idioma de la aplicación')}</FieldLabel>
          <View style={{ alignItems: 'flex-start' }}>
            <LanguageSwitch />
          </View>
        </Section>

        {/* Security */}
        <Section title={t('SÉCURITÉ', 'SECURITY', 'SEGURIDAD')}>
          <Pressable onPress={changePassword} style={st.action}>
            <MaterialIcons name="lock-reset" size={20} color={C.accent} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }}>{t('Changer le mot de passe', 'Change password', 'Cambiar la contraseña')}</Text>
              <Text style={{ color: C.textMuted, fontSize: 12, marginTop: 2 }}>{t('Un lien vous sera envoyé par e-mail', 'A link will be sent to you by email', 'Te enviaremos un enlace por correo')}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={C.textMuted} />
          </Pressable>
        </Section>

        <SecondaryButton label={t('Se déconnecter', 'Sign out', 'Cerrar sesión')} onPress={p.onLogout} />
        <Gap h={24} />
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={st.overline}>{title}</Text>
      <View style={st.card}>{children}</View>
    </View>
  );
}

function Row(p: { icon: React.ComponentProps<typeof MaterialIcons>['name']; label: string; value: string; valueColor?: string; last?: boolean }) {
  return (
    <View style={[st.row, !p.last && { borderBottomWidth: 1, borderBottomColor: C.line }]}>
      <MaterialIcons name={p.icon} size={18} color={C.textSecondary} />
      <Text style={{ color: C.textSecondary, fontSize: 13, marginLeft: 10 }}>{p.label}</Text>
      <Text numberOfLines={1} style={{ flex: 1, textAlign: 'right', color: p.valueColor ?? C.text, fontSize: 13, fontWeight: '600', marginLeft: 12 }}>
        {p.value}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  avatar: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.onAccent, fontSize: 32, fontWeight: '800' },
  name: { color: C.text, fontSize: 22, fontWeight: '800', marginTop: 12 },
  overline: { color: C.accent, fontSize: 10, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
  card: { padding: 14, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  action: { flexDirection: 'row', alignItems: 'center' },
});
