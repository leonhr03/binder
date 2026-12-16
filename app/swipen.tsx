import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library/legacy';

export default function SwipenScreen() {

  const page = await MediaLibrary.getAssetsAsync({
    mediaType: ['photo', 'video'],
    sortBy: [MediaLibrary.SortBy.creationTime],
    first: 50,
  })

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.text}>Swipen</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  text: { color: '#fff', fontSize: 24 },
});
