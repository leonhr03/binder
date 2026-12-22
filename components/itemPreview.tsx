import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Icon from './icon';
import { getDisplayUri } from '../helpers/mediaLibrary';
import type { SwipeItem } from '../helpers/items';
import { colors, radius } from '../helpers/theme';

/** Anzeigbare URI; bei Mediathek-Einträgen muss sie erst aufgelöst werden. */
function useDisplayUri(item: SwipeItem): string | null {
  const [uri, setUri] = useState<string | null>(item.source === 'files' ? item.uri : null);

  useEffect(() => {
    if (item.source === 'files') {
      setUri(item.uri);
      return;
    }
    let cancelled = false;
    getDisplayUri(item.asset).then((result) => {
      if (!cancelled) setUri(result);
    });
    return () => {
      cancelled = true;
    };
  }, [item]);

  return uri;
}

function FileBadge({ item, small }: { item: SwipeItem; small?: boolean }) {
  const label = item.source === 'files' && item.extension ? item.extension.slice(0, 5).toUpperCase() : 'DATEI';
  return (
    <View style={styles.center}>
      <Icon name="file" size={small ? 34 : 120} color={colors.accent} strokeWidth={small ? 1.5 : 1} />
      <Text style={small ? styles.labelSmall : styles.label}>{label}</Text>
    </View>
  );
}

function PreviewVideo({ uri, active }: { uri: string; active: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);

  return <VideoView player={player} style={styles.fill} contentFit="contain" nativeControls={active} />;
}

/** Große Vorschau auf der Swipe-Karte */
export function ItemPreview({ item, active }: { item: SwipeItem; active: boolean }) {
  const uri = useDisplayUri(item);
  const [failed, setFailed] = useState(false);

  if (item.kind === 'file' || failed) return <FileBadge item={item} />;
  if (!uri) return null;
  if (item.kind === 'video') return <PreviewVideo uri={uri} active={active} />;
  return <Image source={{ uri }} style={styles.fill} resizeMode="contain" onError={() => setFailed(true)} />;
}

/** Kleine Kachel im Papierkorb */
export function ItemThumbnail({ item }: { item: SwipeItem }) {
  const uri = useDisplayUri(item);
  const [failed, setFailed] = useState(false);
  // Videos aus dem Dateisystem haben kein fertiges Vorschaubild
  const hasImage = item.kind === 'photo' || (item.kind === 'video' && item.source === 'media');

  if (!hasImage || failed) return <FileBadge item={item} small />;
  return (
    <>
      {uri && <Image source={{ uri }} style={styles.fill} resizeMode="cover" onError={() => setFailed(true)} />}
      {item.kind === 'video' && (
        <View style={styles.videoBadge}>
          <Icon name="video" size={14} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  labelSmall: { color: colors.text, fontSize: 11, fontWeight: '700' },
  videoBadge: { position: 'absolute', right: 5, bottom: 5, padding: 4, borderRadius: radius.small, backgroundColor: 'rgba(0,0,0,0.6)' },
});
