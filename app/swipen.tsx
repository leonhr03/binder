import { useEffect, useState } from 'react';
import { StyleSheet, Text, Image, View, Modal, Button } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { getDisplayUri, loadMediaPage, requestMediaPermission, type MediaAsset } from '../helpers/mediaLibrary';
import Swipeable, { SwipeDirection } from 'react-native-gesture-handler/ReanimatedSwipeable';

export default function SwipenScreen() {
  const { type } = useLocalSearchParams<{ type?: 'photo' | 'video' }>();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [index, setIndex] = useState(0);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [trashCan, setTrashCan] = useState<number[]>([])
  const [openTrashCanAlert, setOpenTrashCanAlert] = useState(false)
  const [trashCanAssets, setTrashCanAssets] = useState([])

  const current = assets[index];

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const permission = await requestMediaPermission();
      if (!permission.granted) return;

      try {
        const page = await loadMediaPage(undefined, undefined, type ? [type] : undefined);
        if (!cancelled) {
          setAssets(page.assets);
          setIndex(0);
        }
      } catch (error) {
        console.warn('[Swipen] Medien konnten nicht geladen werden:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [type]);


  useEffect(() => {
    setImageUri(null);
    if (!current) return;
    let cancelled = false;
    getDisplayUri(current).then((uri) => {
      if (!cancelled) setImageUri(uri);
    });
    return () => {
      cancelled = true;
    };
  }, [current]);

  const loadTrashCan = () => {
    const trashCanArray = []

    trashCan.forEach((i) => {
      trashCanArray.push(assets[i])
    })

    setTrashCanAssets(trashCanArray)
  }

  const handleSwipeOpen = (direction: SwipeDirection.LEFT | SwipeDirection.RIGHT) => {
    if (direction === SwipeDirection.LEFT) {
      setTrashCan(prev => [...prev, index])
    }
    setIndex((i) => i + 1);
  };

  const renderLeftActions = () => (
    <View style={styles.leftAction}>
      <Text style={styles.actionText}>Behalten</Text>
    </View>
  );

  const renderRightActions = () => (
    <View style={styles.leftAction}>
      <Text style={[styles.actionText, styles.deleteText]}>Löschen</Text>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.text}>{type === 'video' ? 'Videos' : type === 'photo' ? 'Bilder' : 'Swipen'}</Text>
      <Text style={styles.subtext}>
        {assets.length > 0 ? `${Math.min(index + 1, assets.length)} von ${assets.length}` : 'Lädt …'}
      </Text>

      {assets.length > 0 && !current && <Text style={styles.subtext}>Fertig – keine weiteren Medien.</Text>}

      {current && imageUri && (
        <Swipeable
          key={current.id}
          renderLeftActions={renderLeftActions}
          renderRightActions={renderRightActions}
          onSwipeableOpen={handleSwipeOpen}
          leftThreshold={80}
          rightThreshold={80}
          containerStyle={styles.swipeable}
          childrenContainerStyle={styles.swipeable}
        >
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
            onError={(e) => console.warn('[Swipen] Bild konnte nicht geladen werden:', imageUri, e.nativeEvent.error)}
          />
        </Swipeable>
      )}

      <Button onPress={() => setOpenTrashCanAlert(true)} title="Papierkorb" />

      <Text style={{color: "white"}}>{trashCan}</Text>

      <Modal
        visible={openTrashCanAlert}
        transparent
        animationType="slide"
        onRequestClose={() => setOpenTrashCanAlert(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <Text style={{ color: 'white' }}>Hello</Text>
            <Button onPress={() => setOpenTrashCanAlert(false)} title="Schließen" />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  text: { color: '#fff', fontSize: 24 },
  subtext: { color: '#9BA1A6', fontSize: 14 },
  image: { flex: 1, width: '100%', borderRadius: 16 },
  swipeable: { flex: 1 },
  leftAction: { width: 120, justifyContent: 'center', alignItems: 'center' },
  actionText: { color: '#30A46C', fontSize: 18, fontWeight: '700' },
  deleteText: { color: '#E5484D' },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#1A1B1F', height: '50%', padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 }
});
