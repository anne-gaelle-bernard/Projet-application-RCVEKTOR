import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';

/** Shows a short message at the bottom of the screen (same look on Android and iPhone). */
const ToastContext = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastHost({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((msg: string) => {
    setText(msg);
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start();
    }, 2200);
  }, [opacity]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const translateY = opacity.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  return (
    <ToastContext.Provider value={show}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={[s.wrap, { bottom: insets.bottom + 96, opacity, transform: [{ translateY }] }]}
      >
        {!!text && <Text style={s.toast}>{text}</Text>}
      </Animated.View>
    </ToastContext.Provider>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  toast: {
    color: C.text, fontSize: 13, textAlign: 'center', overflow: 'hidden',
    backgroundColor: C.surfaceHi, borderColor: C.line, borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 10,
  },
});
