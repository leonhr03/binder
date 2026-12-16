import { DimensionValue, StyleSheet, View } from 'react-native';

type Props = {
  /** Wert zwischen 0 und 1 */
  progress: number;
  height?: number;
  color?: string;
};

export default function ProgressBar({ progress, height = 8, color = '#fb923c' }: Props) {
  // clamp, a bad API response should not render a fill wider than its track
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  const width = `${pct}%` as DimensionValue;

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
    >
      <View style={[styles.fill, { width, backgroundColor: color, borderRadius: height / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  fill: { height: '100%' },
});
