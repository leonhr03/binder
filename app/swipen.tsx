import { useEffect, useState } from 'react';
import { StyleSheet, Text, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { loadMediaPage, requestMediaPermission, type MediaAsset } from '../helpers/mediaLibrary';

export default function SwipenScreen() {
  const { type } = useLocalSearchParams<{ type?: 'photo' | 'video' }>();
  const [assets, setAssets] = useState<MediaAsset[]>([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const permission = await requestMediaPermission();
      if (!permission.granted) return;

      try {
        const page = await loadMediaPage(undefined, undefined, type ? [type] : undefined);
        if (!cancelled) setAssets(page.assets);
      } catch (error) {
        console.warn('[Swipen] Medien konnten nicht geladen werden:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [type]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.text}>{type === 'video' ? 'Videos' : type === 'photo' ? 'Bilder' : 'Swipen'}</Text>
      <Text style={styles.subtext}>{assets.length} Medien geladen</Text>
      <Image src={assets[0]}/>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  text: { color: '#fff', fontSize: 24 },
  subtext: { color: '#9BA1A6', fontSize: 14 },
});
