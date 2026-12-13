import { ComponentProps, ReactNode, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, KeyboardTypeOptions, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useLang } from '../lib/i18n';
import { C, accentGradient } from '../theme';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

export function Brand() {
  return (
    <View style={s.row}>
      <Image source={require('../../assets/logo.png')} style={{ width: 30, height: 30 }} />
      <Text style={s.brand}>RCVEKTOR</Text>
    </View>
  );
}

export function FieldLabel({ children }: { children: string }) {
  return <Text style={s.fieldLabel}>{children}</Text>;
}

export function InputField(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  icon: IconName;
  keyboard?: KeyboardTypeOptions;
  password?: boolean;
}) {
  const { t } = useLang();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={[s.input, focused && { borderColor: 'rgba(227,6,19,0.6)' }]}>
      <MaterialIcons name={props.icon} size={18} color={C.textSecondary} />
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor={C.textMuted}
        keyboardType={props.keyboard ?? 'default'}
        secureTextEntry={props.password && !visible}
        autoCapitalize={props.keyboard === 'email-address' || props.password ? 'none' : 'sentences'}
        autoCorrect={false}
        autoComplete={props.password ? 'password' : props.keyboard === 'email-address' ? 'email' : 'off'}
        selectionColor={C.accent}
        cursorColor={C.accent}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={s.inputText}
      />
      {props.password && (
        <Pressable
          onPress={() => setVisible(!visible)} hitSlop={10}
          accessibilityLabel={t('Afficher le mot de passe', 'Show password', 'Mostrar contraseña')}
        >
          <MaterialIcons name={visible ? 'visibility-off' : 'visibility'} size={18} color={C.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

export function PasswordField(p: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <InputField {...p} icon="lock-outline" password />;
}

export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[s.check, checked && { backgroundColor: C.accent, borderColor: C.accent }]}>
      {checked && <MaterialIcons name="check" size={12} color={C.onAccent} />}
    </View>
  );
}

export function PrimaryButton(p: { label: string; onPress: () => void; loading?: boolean; icon?: IconName; iconRight?: boolean; height?: number }) {
  const h = p.height ?? 50;
  return (
    <Pressable onPress={p.onPress} disabled={p.loading} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
      <LinearGradient colors={accentGradient} style={[s.primary, { height: h }]}>
        {p.loading ? (
          <ActivityIndicator color={C.onAccent} />
        ) : (
          <View style={s.row}>
            {p.icon && !p.iconRight && <MaterialIcons name={p.icon} size={18} color={C.onAccent} style={{ marginRight: 6 }} />}
            <Text style={s.primaryText}>{p.label}</Text>
            {p.icon && p.iconRight && <MaterialIcons name={p.icon} size={18} color={C.onAccent} style={{ marginLeft: 6 }} />}
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function SecondaryButton(p: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={p.onPress} style={({ pressed }) => [s.secondary, pressed && { backgroundColor: C.surfaceHi }]}>
      <Text style={s.secondaryText}>{p.label}</Text>
    </Pressable>
  );
}

export function FooterLink(p: { prefix: string; link: string; onPress: () => void }) {
  return (
    <View style={s.row}>
      <Text style={{ color: C.textSecondary, fontSize: 13 }}>{p.prefix}</Text>
      <Pressable onPress={p.onPress} hitSlop={8}>
        <Text style={{ color: C.accent, fontSize: 13, fontWeight: '600' }}>{p.link}</Text>
      </Pressable>
    </View>
  );
}

export function BackHeader({ onBack }: { onBack: () => void }) {
  const { t } = useLang();
  return (
    <View style={[s.row, { paddingTop: 12, paddingBottom: 20 }]}>
      <Pressable onPress={onBack} hitSlop={12} accessibilityLabel={t('Retour', 'Back', 'Atrás')}>
        <MaterialIcons name="arrow-back" size={22} color={C.text} />
      </Pressable>
      <View style={{ width: 10 }} />
      <Brand />
    </View>
  );
}

/** Lets the keyboard push the form up instead of covering it. */
function KeyboardScroll({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {children}
        <View style={{ height: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Layout shared by the Connexion and Inscription screens. */
export function AuthScaffold(p: {
  onBack: () => void;
  title: string;
  subtitle: string;
  loginSelected: boolean;
  onTabLogin: () => void;
  onTabSignup: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const { t } = useLang();
  return (
    <View style={s.page}>
      <BackHeader onBack={p.onBack} />
      <KeyboardScroll>
        <Text style={s.title}>{p.title}</Text>
        <Text style={s.subtitle}>{p.subtitle}</Text>
        <View style={s.tabs}>
          {[
            { label: t('Connexion', 'Sign in', 'Acceder'), on: p.loginSelected, onPress: p.onTabLogin },
            { label: t('Inscription', 'Sign up', 'Registro'), on: !p.loginSelected, onPress: p.onTabSignup },
          ].map((tab) => (
            <Pressable key={tab.label} onPress={tab.onPress} style={[s.tab, tab.on && s.tabOn]}>
              <Text style={{ fontSize: 13, color: tab.on ? C.text : C.textSecondary, fontWeight: tab.on ? '600' : '400' }}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>
        {p.children}
      </KeyboardScroll>
      <View style={{ alignItems: 'center', paddingVertical: 18 }}>{p.footer}</View>
    </View>
  );
}

/** Layout of the single-purpose screens (forgot password, confirm e-mail). */
export function SimpleScaffold(p: { onBack: () => void; icon: IconName; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <View style={s.page}>
      <BackHeader onBack={p.onBack} />
      <KeyboardScroll>
        <View style={s.bigIcon}>
          <MaterialIcons name={p.icon} size={28} color={C.accent} />
        </View>
        <Text style={s.title}>{p.title}</Text>
        {!!p.subtitle && <Text style={s.subtitle}>{p.subtitle}</Text>}
        <View style={{ height: 20 }} />
        {p.children}
      </KeyboardScroll>
    </View>
  );
}

/** Grey box with an e-mail address highlighted inside a sentence. */
export function InfoText(p: { before: string; email: string; after: string }) {
  return (
    <View style={s.info}>
      <Text style={{ color: C.textSecondary, fontSize: 13, lineHeight: 19 }}>
        {p.before}
        <Text style={{ color: C.text, fontWeight: '600' }}>{p.email}</Text>
        {p.after}
      </Text>
    </View>
  );
}

export const Gap = ({ h = 0, w = 0 }: { h?: number; w?: number }) => <View style={{ height: h, width: w }} />;

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  page: { flex: 1, paddingHorizontal: 20 },
  brand: { marginLeft: 8, fontSize: 18, fontWeight: '800', letterSpacing: 0.3, color: C.silver },
  title: { color: C.text, fontSize: 24, fontWeight: '700' },
  subtitle: { color: C.textSecondary, fontSize: 13, lineHeight: 18, marginTop: 6 },
  fieldLabel: { color: C.textSecondary, fontSize: 12, marginBottom: 6 },
  input: {
    flexDirection: 'row', alignItems: 'center', height: 50, borderRadius: 12, paddingHorizontal: 14, gap: 10,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  inputText: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 0, height: '100%' },
  check: {
    width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: C.textMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  primary: {
    borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,43,43,0.6)',
  },
  primaryText: { color: C.onAccent, fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  secondary: {
    height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  secondaryText: { color: C.text, fontSize: 14, fontWeight: '600' },
  tabs: {
    flexDirection: 'row', height: 44, borderRadius: 12, padding: 4, marginTop: 16, marginBottom: 20,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  tab: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.surfaceHi, borderWidth: 1, borderColor: C.line },
  bigIcon: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    backgroundColor: 'rgba(227,6,19,0.12)', borderWidth: 1, borderColor: 'rgba(227,6,19,0.4)',
  },
  info: { padding: 14, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
});
