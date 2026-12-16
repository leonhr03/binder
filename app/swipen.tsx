import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loadMediaPage, requestMediaPermission, type MediaAsset } from '../helpers/mediaLibrary';

export default function SwipenScreen() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const permission = await requestMediaPermission();
      if (!permission.granted) return;

      try {
        const page = await loadMediaPage();
        if (!cancelled) setAssets(page.assets);
      } catch (error) {
        console.warn('[Swipen] Medien konnten nicht geladen werden:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.text}>Swipen</Text>
      <Text style={styles.subtext}>{assets.length} Medien geladen</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  text: { color: '#fff', fontSize: 24 },
  subtext: { color: '#9BA1A6', fontSize: 14 },
});
