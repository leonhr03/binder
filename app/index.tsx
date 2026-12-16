import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {progressBar} from 'components/progressBar.tsx';

export default function StartScreen() {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16 }}>
      <Text style={styles.heading}>Ausmisten</Text>

      <View style={styles.volumeCard}>
          <Text>43 GB</Text>

          <progressBar  />
      </View>

      <View style={styles.row}>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
});
