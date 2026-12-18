// Swipe through the driver's car photos, with dots showing which one is on screen.
import { useEffect, useRef, useState } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { C } from '../theme';

type Props = {
  uris: string[];
  index: number;
  onIndex: (i: number) => void;
  onPress?: () => void;
  /** 'card': 16:10 rounded frame; 'full': fills its parent, whole photo visible. */
  mode?: 'card' | 'full';
};

export function PhotoCarousel({ uris, index, onIndex, onPress, mode = 'card' }: Props) {
  const ref = useRef<ScrollViewInstance>(null);
  const [w, setW] = useState(0);
  const count = uris.length;

  // Keep the shown photo in place when the width or the chosen photo changes.
  useEffect(() => {
    if (w) ref.current?.scrollTo({ x: index * w, animated: false });
  }, [w, count]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i));
    onIndex(next);
    ref.current?.scrollTo({ x: next * w, animated: true });
  };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!w) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / w);
    if (i !== index && i >= 0 && i < count) onIndex(i);
  };

  const full = mode === 'full';
  return (
    <View style={full ? { flex: 1, width: '100%' } : st.card} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onEnd}
        onScrollEndDrag={Platform.OS === 'web' ? onEnd : undefined}
        onScroll={Platform.OS === 'web' ? onEnd : undefined}
        scrollEventThrottle={100}
        style={{ flex: 1 }}
      >
        {uris.map((u, i) => (
          <Pressable key={u.slice(-60) + i} onPress={onPress} style={{ width: w || 1, height: '100%' }}>
            <Image source={{ uri: u }} style={{ width: '100%', height: '100%' }} resizeMode={full ? 'contain' : 'cover'} accessibilityLabel={`RC8B4e ${i + 1}/${count}`} />
          </Pressable>
        ))}
      </ScrollView>

      {count > 1 && (
        <>
          {Platform.OS === 'web' && index > 0 && (
            <Pressable onPress={() => go(index - 1)} style={[st.arrow, { left: 8 }]} accessibilityLabel="‹">
              <MaterialIcons name="chevron-left" size={24} color={C.text} />
            </Pressable>
          )}
          {Platform.OS === 'web' && index < count - 1 && (
            <Pressable onPress={() => go(index + 1)} style={[st.arrow, { right: 8 }]} accessibilityLabel="›">
              <MaterialIcons name="chevron-right" size={24} color={C.text} />
            </Pressable>
          )}
          <View style={[st.dots, full && { bottom: 4 }]} pointerEvents="box-none">
            {uris.map((u, i) => (
              <Pressable key={u.slice(-60) + i} onPress={() => go(i)} hitSlop={6} accessibilityLabel={`${i + 1}/${count}`}>
                <View style={[st.dot, i === index && st.dotOn]} />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  card: { width: '100%', aspectRatio: 16 / 10, borderRadius: 12, overflow: 'hidden', backgroundColor: C.bg },
  dots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.45)' },
  dotOn: { width: 18, backgroundColor: C.accent },
  arrow: {
    position: 'absolute', top: '50%', marginTop: -18, width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)',
  },
});
