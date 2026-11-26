import {useEffect, useRef} from 'react';
import {Animated, Easing, Image, StyleSheet} from 'react-native';
import {layout, typography, type Theme} from '../theme';
import {useReducedMotion} from './motion';

/**
 * Brand beat between the plain launch window and the Today skeleton. The mark never
 * holds as a static logo: once the beat finishes the overlay fades, skeleton or app.
 */
export function OpeningMotion({theme, onComplete}: {
  theme: Theme;
  onComplete: () => void;
}) {
  const reduced = useReducedMotion();
  const beat = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) { onComplete(); return; }
    const animation = Animated.timing(beat, {
      toValue: 1,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [beat, reduced, onComplete]);

  useEffect(() => {
    if (reduced) return;
    const exit = Animated.timing(opacity, {
      toValue: 0,
      duration: 240,
      delay: 760,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    });
    exit.start(({finished}) => { if (finished) onComplete(); });
    return () => exit.stop();
  }, [opacity, reduced, onComplete]);

  const reveal = (from: number, to: number) =>
    beat.interpolate({inputRange: [0, from, to, 1], outputRange: [0, 0, 1, 1]});
  const markStyle = reduced ? undefined : {
    opacity: beat.interpolate({inputRange: [0, 0.16, 1], outputRange: [0, 1, 1]}),
    transform: [
      {translateY: beat.interpolate({inputRange: [0, 0.5, 1], outputRange: [16, 0, 0]})},
      {scale: beat.interpolate({inputRange: [0, 0.55, 0.78, 1], outputRange: [0.78, 1.07, 0.97, 1]})},
    ],
  };
  const wordmarkStyle = reduced ? undefined : {
    opacity: reveal(0.3, 0.85),
    transform: [{translateY: beat.interpolate({inputRange: [0, 0.55, 1], outputRange: [12, 0, 0]})}],
  };

  return <Animated.View
    accessible accessibilityRole="image" accessibilityLabel="Opening Nudge"
    style={[StyleSheet.absoluteFill, styles.overlay, {backgroundColor: theme.accent, opacity: reduced ? 0 : opacity}]}
  >
    <Animated.View pointerEvents="none" style={markStyle}>
      <Image accessible={false} source={require('../../assets/mark-white.png')} style={styles.mark}/>
    </Animated.View>
    <Animated.Text accessible={false} style={[styles.wordmark, {color: theme.onAccent, opacity: reduced ? 1 : undefined}, wordmarkStyle]}>Nudge</Animated.Text>
  </Animated.View>;
}

const styles = StyleSheet.create({
  overlay: {alignItems: 'center', justifyContent: 'center', gap: layout.space.sm},
  mark: {width: 150, height: 150},
  wordmark: {...typography.hero, fontSize: 36, lineHeight: 46, textAlign: 'center'},
});
