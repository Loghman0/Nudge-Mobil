import {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Image, StyleSheet, View} from 'react-native';
import {layout, typography, type Theme} from '../theme';
import {useReducedMotion} from './motion';

export function OpeningMotion({ready, theme, onComplete}: {
  ready: boolean;
  theme: Theme;
  onComplete: () => void;
}) {
  const reduced = useReducedMotion();
  const beat = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (reduced) return;
    beat.setValue(0);
    const animation = Animated.timing(beat, {
      toValue: 1,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start(({finished}) => { if (finished) setSettled(true); });
    return () => animation.stop();
  }, [beat, reduced]);

  useEffect(() => {
    if (!ready || (!reduced && !settled)) return;
    if (reduced) { onComplete(); return; }
    const exit = Animated.timing(opacity, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    });
    exit.start(({finished}) => { if (finished) onComplete(); });
    return () => exit.stop();
  }, [ready, reduced, settled, opacity, onComplete]);

  const reveal = (from: number, to: number) =>
    beat.interpolate({inputRange: [0, from, to, 1], outputRange: [0, 0, 1, 1]});
  const markStyle = reduced ? undefined : {
    opacity: beat.interpolate({inputRange: [0, 0.16, 1], outputRange: [0, 1, 1]}),
    transform: [{scale: beat.interpolate({inputRange: [0, 0.55, 0.78, 1], outputRange: [0.8, 1.07, 0.97, 1]})}],
  };
  const glowStyle = reduced ? {opacity: 1} : {
    opacity: reveal(0.05, 0.6),
    transform: [{scale: beat.interpolate({inputRange: [0, 1], outputRange: [0.7, 1]})}],
  };
  const ringStyle = reduced ? {opacity: 0.6} : {
    opacity: beat.interpolate({inputRange: [0, 0.3, 0.8, 1], outputRange: [0, 0.7, 0.5, 0.35]}),
    transform: [{scale: beat.interpolate({inputRange: [0, 1], outputRange: [0.86, 1.12]})}],
  };

  return <Animated.View
    accessible accessibilityRole="image" accessibilityLabel="Opening Nudge"
    style={[StyleSheet.absoluteFill, styles.overlay, {backgroundColor: theme.surface, opacity}]}
  >
    <View style={styles.stage} pointerEvents="none">
      <Animated.View style={[styles.glow, {backgroundColor: theme.highlightSurface}, glowStyle]}/>
      <Animated.View style={[styles.ring, {borderColor: theme.line}, ringStyle]}/>
      <Animated.View style={markStyle}>
        <Image accessible={false} source={require('../../assets/mark.png')} style={styles.mark}/>
      </Animated.View>
    </View>
    <Animated.Text accessible={false} style={[styles.wordmark, {color: theme.text, opacity: reduced ? 1 : reveal(0.3, 0.85)}]}>Nudge</Animated.Text>
    <Animated.Text accessible={false} style={[styles.tagline, {color: theme.muted, opacity: reduced ? 1 : reveal(0.5, 1)}]}>Small choices, clearer you.</Animated.Text>
  </Animated.View>;
}

const styles = StyleSheet.create({
  overlay: {alignItems: 'center', justifyContent: 'center', gap: layout.space.sm},
  stage: {alignItems: 'center', justifyContent: 'center', width: 220, height: 220, marginBottom: layout.space.md},
  glow: {position: 'absolute', width: 200, height: 200, borderRadius: 100},
  ring: {position: 'absolute', width: 220, height: 220, borderRadius: 110, borderWidth: 1},
  mark: {width: 104, height: 104},
  wordmark: {...typography.hero, fontSize: 36, lineHeight: 46, textAlign: 'center'},
  tagline: {...typography.intro, textAlign: 'center'},
});