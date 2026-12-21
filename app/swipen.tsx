import { useEffect, useState } from 'react';
import { StyleSheet, Text, Image, View, Modal, Button, FlatList, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { getDisplayUri, loadMediaPage, requestMediaPermission, type MediaAsset } from '../helpers/mediaLibrary';
import Swipeable, { SwipeDirection } from 'react-native-gesture-handler/ReanimatedSwipeable';
import ArrowBack from "../assets/icons/ArrowBack.tsx"
import { useVideoPlayer, VideoView } from 'expo-video';

export default function SwipenScreen() {
  const { type } = useLocalSearchParams<{ type?: 'photo' | 'video' }>();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [index, setIndex] = useState(0);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [trashCan, setTrashCan] = useState<number[]>([])
  const [openTrashCanAlert, setOpenTrashCanAlert] = useState(false)
  const [trashCanAssets, setTrashCanAssets] = useState<MediaAsset[]>([])
  const [imageArea, setImageArea] = useState<{ width: number; height: number } | null>(null)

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
    const trashCanArray: MediaAsset[] = []

    trashCan.forEach((i) => {
      if (assets[i]) trashCanArray.push(assets[i])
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

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        >
          <ArrowBack/>
        </TouchableOpacity>
        <Text style={styles.text}>{type === 'video' ? 'Videos' : type === 'photo' ? 'Bilder' : 'Swipen'}</Text>
      
      </View>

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
          <View
            style={styles.imageWrapper}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              setImageArea({ width, height });
            }}
          >
            {imageArea && (current.mediaType === 'video' ? (
              <SwipeVideo uri={imageUri} style={[styles.image, fitImage(current, imageArea)]} />
            ) : (
              <Image
                source={{ uri: imageUri }}
                style={[styles.image, fitImage(current, imageArea)]}
                resizeMode="contain"
                onError={(e) => console.warn('[Swipen] Bild konnte nicht geladen werden:', imageUri, e.nativeEvent.error)}
              />
            ))}
          </View>
        </Swipeable>
      )}

      <Button
        onPress={() => {
          loadTrashCan();
          setOpenTrashCanAlert(true);
        }}
        title={`Papierkorb (${trashCan.length})`}
      />

      <Text style={{color: "white"}}>{trashCan}</Text>

      <Modal visible={openTrashCanAlert} transparent animationType="slide" onRequestClose={() => setOpenTrashCanAlert(false)}>
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Papierkorb</Text>
            <Text style={styles.subtext}>
              {trashCanAssets.length === 0
                ? 'Noch nichts zum Löschen markiert.'
                : `${trashCanAssets.length} ${trashCanAssets.length === 1 ? 'Element' : 'Elemente'} markiert`}
            </Text>

            <FlatList
              data={trashCanAssets}
              keyExtractor={(item) => item.id}
              numColumns={3}
              style={styles.grid}
              columnWrapperStyle={styles.gridRow}
              contentContainerStyle={styles.gridContent}
              renderItem={({ item }) => <TrashThumbnail asset={item} />}
            />

            <Button onPress={() => setOpenTrashCanAlert(false)} title="Schließen" />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/**
 * Berechnet die Größe, mit der das Bild komplett in den verfügbaren Bereich passt
 * (wie resizeMode="contain"), damit die View genau so groß ist wie das sichtbare Bild
 * und borderRadius an den Bildecken greift.
 */
function fitImage(asset: MediaAsset, area: { width: number; height: number }) {
  if (!asset.width || !asset.height) return { width: area.width, height: area.height };
  const scale = Math.min(area.width / asset.width, area.height / asset.height);
  return { width: asset.width * scale, height: asset.height * scale };
}

function SwipeVideo({ uri, style }: { uri: string; style: StyleProp<ViewStyle> }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });

  return (
    <VideoView
      player={player}
      style={[style, { overflow: 'hidden' }]}
      contentFit="contain"
      nativeControls
    />
  );
}

function TrashThumbnail({ asset }: { asset: MediaAsset }) {
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDisplayUri(asset).then((u) => {
      if (!cancelled) setUri(u);
    });
    return () => {
      cancelled = true;
    };
  }, [asset]);

  return (
    <View style={styles.thumb}>
      {uri && <Image source={{ uri }} style={styles.thumbImage} resizeMode="cover" />}
      {asset.mediaType === 'video' && (
        <View style={styles.videoBadge}>
          <Text style={styles.videoBadgeText}>▶</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0E11' },
  header: { flexDirection: "row", justifyContent: "center", alignItems: "center" },
  backButton: { position: "absolute", left: 0 },
  text: { color: '#fff', fontSize: 24, textAlign: "center" },
  subtext: { color: '#9BA1A6', fontSize: 14 },
  imageWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { borderRadius: 16 },
  swipeable: { flex: 1 },
  leftAction: { width: 120, justifyContent: 'center', alignItems: 'center' },
  actionText: { color: '#30A46C', fontSize: 18, fontWeight: '700' },
  deleteText: { color: '#E5484D' },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#1A1B1F', height: '50%', padding: 16, gap: 8, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  grid: { flex: 1 },
  gridContent: { gap: 6, paddingVertical: 4 },
  gridRow: { gap: 6 },
  thumb: { width: '32%', aspectRatio: 1, borderRadius: 8, overflow: 'hidden', backgroundColor: '#2A2B30' },
  thumbImage: { width: '100%', height: '100%' },
  videoBadge: { position: 'absolute', right: 4, bottom: 4, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  videoBadgeText: { color: '#fff', fontSize: 10 },
});
