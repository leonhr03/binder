import {StyleSheet, View, Text} from "react-native"

type Props = {
  title: string,
  volume: string
};

export default function DirectoryCard({ title, volume }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{title}</Text>
      <Text style={styles.volumeText}>{volume}GB</Text>
    </View>
  )
  
  
}

const styles = StyleSheet.create({
  card: {padding: 16, gap: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', width: "50%" },
  heading: {color: '#fff', fontSize: 16, fontWeight: '600'},
  volumeText: {color: '#fff', fontSize: 10},
})