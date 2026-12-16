import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProgressBar from '../components/progressBar';
import DirectoryCard from '../components/directoryCard';

const usedGB = 43;
const totalGB = 128;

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

      <View style={styles.row}>
        <DirectoryCard title={"Bilder"} volume={"12"}/>
        <DirectoryCard title={"Bilder"} volume={"12"}/>
      </View>
      <View style={styles.row}>
        <DirectoryCard title={"Bilder"} volume={"12"}/>
        <DirectoryCard title={"Bilder"} volume={"12"}/>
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
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
