// Building blocks shared by the home and garage screens.
import { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { IconName } from './ui';
import { useCarPhoto } from '../lib/carPhoto';
import { C } from '../theme';

/** The driver's own photo if there is one, else the studio photo with its edges faded into the card. */
export function CarPhoto() {
  const own = useCarPhoto();
  if (own) {
    return (
      <View style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: 12, overflow: 'hidden', backgroundColor: C.bg }}>
        <Image source={{ uri: own }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="RC8B4e" />
      </View>
    );
  }
  return <StudioCarPhoto />;
}

/** The original studio photo of the car, edges faded into the card. */
export function StudioCarPhoto() {
  const fade = (dir: 'h' | 'v', reverse: boolean) => (
    <LinearGradient
      pointerEvents="none"
      colors={reverse ? ['transparent', C.surface] : [C.surface, 'transparent']}
      start={{ x: 0, y: 0 }}
      end={dir === 'h' ? { x: 1, y: 0 } : { x: 0, y: 1 }}
      style={[
        { position: 'absolute' },
        dir === 'h'
          ? { top: 0, bottom: 0, width: '14%', [reverse ? 'right' : 'left']: 0 }
          : { left: 0, right: 0, height: '20%', [reverse ? 'bottom' : 'top']: 0 },
      ]}
    />
  );
  return (
    <View style={{ width: '100%', aspectRatio: 552 / 241, overflow: 'hidden' }}>
      <Image source={require('../../assets/car.png')} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="Buggy RC8B4e" />
      {fade('h', false)}
      {fade('h', true)}
      {fade('v', false)}
      {fade('v', true)}
    </View>
  );
}

export function Card({ children, accentEdge }: { children: ReactNode; accentEdge?: boolean }) {
  return <View style={[cs.card, accentEdge && { borderColor: 'rgba(227,6,19,0.45)' }]}>{children}</View>;
}

export const Overline = ({ children }: { children: string }) => (
  <Text style={{ color: C.accent, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 }}>{children}</Text>
);

export function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={cs.row} hitSlop={8}>
      <Text style={{ color: C.textSecondary, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <MaterialIcons name="north-east" size={13} color={C.accent} style={{ marginLeft: 3 }} />
    </Pressable>
  );
}

export function SmallButton(p: { label: string; leading?: IconName; trailing?: IconName; onPress: () => void }) {
  return (
    <Pressable onPress={p.onPress} style={({ pressed }) => [cs.small, pressed && { backgroundColor: C.surfaceHi }]}>
      {p.leading && <MaterialIcons name={p.leading} size={17} color={C.text} style={{ marginRight: 6 }} />}
      <Text numberOfLines={1} style={{ color: C.text, fontSize: 12, fontWeight: '600', flexShrink: 1 }}>{p.label}</Text>
      {p.trailing && <MaterialIcons name={p.trailing} size={15} color={C.textSecondary} style={{ marginLeft: 6 }} />}
    </Pressable>
  );
}

const cs = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  card: { marginBottom: 12, padding: 16, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  small: {
    flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
  },
});
