import { useEffect, useImperativeHandle, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ItemPreview } from './itemPreview';
import { formatBytes, formatDate, type SwipeItem } from '../helpers/items';
import { colors, radius } from '../helpers/theme';

export type SwipeDecision = 'keep' | 'trash';
export type SwipeCardHandle = { swipe: (decision: SwipeDecision) => void };

type Props = {
  item: SwipeItem;
  /** Oberste Karte: nur sie reagiert auf Gesten */
  active: boolean;
  onDecide: (item: SwipeItem, decision: SwipeDecision) => void;
  ref?: Ref<SwipeCardHandle>;
};

const DISTANCE_THRESHOLD = 110;
const VELOCITY_THRESHOLD = 900;

/** Karte: nach rechts wischen = behalten, nach links = in den Papierkorb. */
export default function SwipeCard({ item, active, onDecide, ref }: Props) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const leaving = useSharedValue(false);

  // „Rückgängig“ während des Wegfliegens: Animation abbrechen und Karte zurücklegen
  useEffect(() => {
    if (active) return;
    x.value = 0;
    leaving.value = false;
  }, [active, x, leaving]);

  const decide = (decision: SwipeDecision) => onDecide(item, decision);

  const flyOut = (decision: SwipeDecision) => {
    'worklet';
    if (leaving.value) return;
    leaving.value = true;
    x.value = withTiming((decision === 'keep' ? 1 : -1) * width * 1.4, { duration: 240 }, (finished) => {
      if (finished) scheduleOnRN(decide, decision);
    });
  };

  useImperativeHandle(ref, () => ({ swipe: flyOut }));

  const pan = Gesture.Pan()
    .enabled(active)
    .activeOffsetX([-12, 12])
    .failOffsetY([-25, 25])
    .onUpdate((event) => {
      if (!leaving.value) x.value = event.translationX;
    })
    .onEnd((event) => {
      if (leaving.value) return;
      const far = Math.abs(event.translationX) > DISTANCE_THRESHOLD;
      // Schneller Wisch zählt nur, wenn er in dieselbe Richtung geht wie die Karte
      const fast = Math.abs(event.velocityX) > VELOCITY_THRESHOLD && event.velocityX * event.translationX > 0;
      if (far || fast) flyOut(event.translationX > 0 ? 'keep' : 'trash');
      else x.value = withSpring(0, { damping: 18, stiffness: 180 });
    })
    .onFinalize((_event, success) => {
      if (!success && !leaving.value) x.value = withSpring(0, { damping: 18, stiffness: 180 });
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { rotate: `${interpolate(x.value, [-width, width], [-14, 14])}deg` }],
  }));
  const keepStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [20, DISTANCE_THRESHOLD], [0, 1], 'clamp') }));
  const trashStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-DISTANCE_THRESHOLD, -20], [1, 0], 'clamp') }));

  const details = [
    item.source === 'files' ? formatBytes(item.size) : null,
    item.date ? formatDate(item.date) : null,
    item.source === 'files' && item.folder ? item.folder : null,
  ].filter(Boolean);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]} pointerEvents={active ? 'auto' : 'none'}>
        <View style={styles.preview}>
          <ItemPreview item={item} active={active} />
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1} ellipsizeMode="middle">{item.name}</Text>
          <Text style={styles.details} numberOfLines={1}>{details.join('  ·  ')}</Text>
        </View>

        <Animated.View pointerEvents="none" style={[styles.stamp, styles.keepStamp, keepStyle]}>
          <Text style={[styles.stampText, { color: colors.keep }]}>BEHALTEN</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.trashStamp, trashStyle]}>
          <Text style={[styles.stampText, { color: colors.delete }]}>LÖSCHEN</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden',
    borderRadius: radius.large, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  preview: { flex: 1 },
  info: { padding: 16, gap: 3, borderTopWidth: 1, borderTopColor: colors.border },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  details: { color: colors.textMuted, fontSize: 13 },
  stamp: { position: 'absolute', top: 28, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.small, borderWidth: 3, backgroundColor: 'rgba(13,14,17,0.75)' },
  keepStamp: { left: 22, borderColor: colors.keep, transform: [{ rotate: '-12deg' }] },
  trashStamp: { right: 22, borderColor: colors.delete, transform: [{ rotate: '12deg' }] },
  stampText: { fontSize: 24, fontWeight: '800', letterSpacing: 1 },
});
