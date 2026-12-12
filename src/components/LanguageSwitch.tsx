import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LANGS, useLang } from '../lib/i18n';
import { C, accentGradient } from '../theme';

/** FR | EN | ES segmented switch. */
export function LanguageSwitch() {
  const { lang, setLang } = useLang();
  return (
    <View style={s.wrap}>
      {LANGS.map((l) => {
        const on = l === lang;
        return (
          <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="button" accessibilityState={{ selected: on }}>
            {on ? (
              <LinearGradient colors={accentGradient} style={s.item}>
                <Text style={[s.label, s.labelOn]}>{l}</Text>
              </LinearGradient>
            ) : (
              <View style={s.item}>
                <Text style={s.label}>{l}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row', gap: 2, padding: 3, borderRadius: 10,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
  item: { width: 40, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, color: C.textSecondary, fontWeight: '500' },
  labelOn: { color: C.onAccent, fontWeight: '700' },
});
