import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProgressBar from '../components/progressBar';
import DirectoryCard from '../components/directoryCard';

const usedGB = 43;
const totalGB = 128;

const directories = [
  { title: 'Bilder', color: '#4F7DF3', volume: '12' },
  { title: 'Videos', color: '#E5484D', volume: '18' },
  { title: 'Dokumente', color: '#30A46C', volume: '4' },
  { title: 'Downloads', color: '#F5A524', volume: '9' },
  { title: 'Sonstiges', color: '#520038', volume: '9' },
];

export default function StartScreen() {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.heading}>Ausmisten</Text>

      <View style={styles.volumeCard}>
        <Text style={styles.volumeHeading}>Speicher belegt</Text>

        <Text style={styles.volumeText}>
          {usedGB} GB von {totalGB} GB
        </Text>

        <ProgressBar progress={usedGB / totalGB} color={"#fff"} />
      </View>

      <Text style={styles.subHeading}>Deine Dateien</Text>

      <View style={styles.grid}>
        {directories.map((dir) => (
          <DirectoryCard key={dir.title} title={dir.title} volume={dir.volume} short={dir.title.slice(0, 3)} color={dir.color} />
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  subHeading: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  volumeCard: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
  volumeText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  volumeHeading: { color: '#fff', fontSize: 16, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginTop: 6 },
});
