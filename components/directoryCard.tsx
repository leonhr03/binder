import {StyleSheet, View, Text, Pressable} from "react-native"

type Props = {
  short: string,
  title: string,
  volume: string,
  color?: string,
  width?: "full" | "half",
  onPress?: () => void
};

export default function DirectoryCard({ short, title, volume, color = "#4F7DF3", width = "half", onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, width === "full" ? styles.full : styles.half, pressed && styles.pressed]}
    >
      <View style={[styles.shortBox, { backgroundColor: color }]}>
        <Text style={styles.shortText}>{short.slice(0, 3)}</Text>
      </View>

      <View style={{ flexDirection: "column", flexShrink: 1 }}>
        <Text style={styles.heading} numberOfLines={1}>{title}</Text>
        <Text style={styles.volumeText}>{volume}GB</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {flexDirection: "row", alignItems: "center", padding: 16, gap: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
  half: {width: "48%"},
  full: {width: "100%"},
  shortBox: {width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center"},
  shortText: {color: '#fff', fontSize: 13, fontWeight: '700', textTransform: "uppercase"},
  heading: {color: '#fff', fontSize: 16, fontWeight: '600'},
  volumeText: {color: '#fff', fontSize: 10},
  pressed: {opacity: 0.6},
})
