import { useEffect, useState } from 'react';
import { StyleSheet, Text, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { getDisplayUri, loadMediaPage, requestMediaPermission, type MediaAsset } from '../helpers/mediaLibrary';
import Swipeable from 'react-native-gesture-handler/Swipeable';

export default function SwipenScreen() {
  const { type } = useLocalSearchParams<{ type?: 'photo' | 'video' }>();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [imageUri, setImageUri] = useState<string | null>(null);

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

  useEffect(() => {
    const asset = assets[0];
    if (!asset) return;
    let cancelled = false;
    getDisplayUri(asset).then((uri) => {
      if (!cancelled) setImageUri(uri);
    });
    return () => {
      cancelled = true;
    };
  }, [assets]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.text}>{type === 'video' ? 'Videos' : type === 'photo' ? 'Bilder' : 'Swipen'}</Text>
      <Text style={styles.subtext}>{assets.length} Medien geladen</Text>
      {imageUri && (
        <Swipeable renderLeftActions={this.renderLeftActions}>
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
            onError={(e) => console.warn('[Swipen] Bild konnte nicht geladen werden:', imageUri, e.nativeEvent.error)}
          />
        </Swipeable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  text: { color: '#fff', fontSize: 24 },
  subtext: { color: '#9BA1A6', fontSize: 14 },
  image: { flex: 1, width: '100%', borderRadius: 16 },
});
