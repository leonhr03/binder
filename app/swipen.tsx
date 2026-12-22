import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import ArrowBack from '../assets/icons/ArrowBack';
import AppButton from '../components/appButton';
import Icon, { type IconName } from '../components/icon';
import ProgressBar from '../components/progressBar';
import SwipeCard, { type SwipeCardHandle, type SwipeDecision } from '../components/swipeCard';
import TrashSheet from '../components/trashSheet';
import { getCategory } from '../helpers/categories';
import { deleteFiles, scanFiles } from '../helpers/files';
import { toMediaItem, type FileItem, type MediaItem, type SwipeItem } from '../helpers/items';
import { deleteMediaAssets, loadMediaPage, requestMediaPermission } from '../helpers/mediaLibrary';
import { colors } from '../helpers/theme';

/** So viele Karten vor dem Ende wird die nächste Seite geladen */
const PRELOAD_DISTANCE = 15;

export default function SwipenScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const category = getCategory(params.category);

  const [items, setItems] = useState<SwipeItem[]>([]);
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [trash, setTrash] = useState<SwipeItem[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const cursor = useRef<string | undefined>(undefined);
  const seenIds = useRef(new Set<string>());
  const loadingRef = useRef(false);
  const unmounted = useRef(false);
  const topCard = useRef<SwipeCardHandle>(null);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
    };
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return;
    if (!category) {
      setError('Diese Kategorie gibt es nicht.');
      return;
    }
    loadingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      if (category.source === 'files') {
        const files = await scanFiles(category, () => unmounted.current);
        if (unmounted.current) return;
        setItems(files);
        setTotal(files.length);
        setHasMore(false);
        return;
      }

      const permission = await requestMediaPermission();
      if (!permission.granted) {
        setError('Ausmisten braucht Zugriff auf deine Fotos und Videos.');
        return;
      }

      // Nach dem Löschen startet der Cursor von vorn, bekannte Einträge werden übersprungen
      let fresh: SwipeItem[] = [];
      let more = true;
      while (fresh.length === 0 && more && !unmounted.current) {
        const page = await loadMediaPage(category, cursor.current);
        if (cursor.current === undefined) setTotal(page.totalCount);
        fresh = page.assets.filter((asset) => !seenIds.current.has(asset.id)).map(toMediaItem);
        cursor.current = page.endCursor;
        more = page.hasNextPage;
      }
      fresh.forEach((item) => seenIds.current.add(item.id));
      setItems((prev) => [...prev, ...fresh]);
      setHasMore(more);
    } catch (e) {
      console.warn('[Swipen] Laden fehlgeschlagen:', e);
      setError(category.source === 'files' ? 'Der Ordner konnte nicht gelesen werden.' : 'Die Medien konnten nicht geladen werden.');
    } finally {
      loadingRef.current = false;
      setIsLoading(false);
    }
  }, [category]);

  const needsMore = hasMore && !isLoading && !isDeleting && !error && items.length - index < PRELOAD_DISTANCE;
  useEffect(() => {
    if (needsMore) loadMore();
  }, [needsMore, loadMore]);

  const handleDecide = (item: SwipeItem, decision: SwipeDecision) => {
    if (decision === 'trash') setTrash((prev) => [...prev, item]);
    setIndex((i) => i + 1);
  };

  const restore = (item: SwipeItem) => setTrash((prev) => prev.filter((t) => t.id !== item.id));

  const undo = () => {
    if (index === 0) return;
    restore(items[index - 1]);
    setIndex(index - 1);
  };

  /** Löscht den Papierkorb. Was nicht gelöscht werden konnte, bleibt markiert. */
  const deleteTrash = async () => {
    // Während eine Seite lädt, würde das Löschen deren Cursor ungültig machen
    if (isDeleting || loadingRef.current) return;
    setIsDeleting(true);

    try {
      const media = trash.filter((item): item is MediaItem => item.source === 'media');
      const files = trash.filter((item): item is FileItem => item.source === 'files');
      const deleted = new Set(deleteFiles(files));

      if (media.length > 0 && (await deleteMediaAssets(media.map((item) => item.asset)))) {
        media.forEach((item) => deleted.add(item.id));
        cursor.current = undefined;
      }

      // Alles im Papierkorb liegt vor `index`, daher rutscht er um genau diese Anzahl nach vorn
      setItems((prev) => prev.filter((item) => !deleted.has(item.id)));
      setIndex((i) => i - deleted.size);
      setTotal((t) => t - deleted.size);
      setTrash((prev) => prev.filter((item) => !deleted.has(item.id)));

      const failedFiles = files.filter((item) => !deleted.has(item.id)).length;
      if (failedFiles > 0) {
        Alert.alert('Nicht alles gelöscht', `${failedFiles} ${failedFiles === 1 ? 'Datei konnte' : 'Dateien konnten'} nicht gelöscht werden.`);
      } else if (deleted.size > 0) {
        setIsTrashOpen(false);
      }
    } catch (e) {
      // iOS meldet auch ein normales Abbrechen im System-Dialog als Fehler
      console.warn('[Swipen] Medien wurden nicht gelöscht:', e);
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDelete = () => {
    // Bei Fotos und Videos fragt das System selbst nach, bei Dateien nicht
    if (category?.source !== 'files') {
      deleteTrash();
      return;
    }
    Alert.alert(
      'Endgültig löschen?',
      `${trash.length} ${trash.length === 1 ? 'Datei wird' : 'Dateien werden'} gelöscht. Das kann nicht rückgängig gemacht werden.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Löschen', style: 'destructive', onPress: deleteTrash },
      ],
    );
  };

  const current = items[index];
  const isWaiting = !current && !error && (isLoading || hasMore);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          style={styles.headerButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Zurück"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        >
          <ArrowBack />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.title} numberOfLines={1}>{category?.title ?? 'Swipen'}</Text>
          {total > 0 && <Text style={styles.counter}>{Math.min(index + 1, total)} von {total}</Text>}
        </View>
        <Pressable
          style={styles.headerButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Papierkorb, ${trash.length} markiert`}
          onPress={() => setIsTrashOpen(true)}
        >
          <Icon name="trash" size={22} />
          {trash.length > 0 && (
            <View style={styles.badge}><Text style={styles.badgeText}>{trash.length}</Text></View>
          )}
        </Pressable>
      </View>

      <ProgressBar progress={total > 0 ? index / total : 0} height={4} color={category?.color} />

      <View style={styles.deck}>
        {/* Nächste Karte liegt schon fertig geladen darunter */}
        {items.slice(index, index + 2).reverse().map((item) => (
          <SwipeCard
            key={item.id}
            ref={item === current ? topCard : undefined}
            item={item}
            active={item === current}
            onDecide={handleDecide}
          />
        ))}

        {isWaiting && (
          <View style={styles.message}>
            <ActivityIndicator color={colors.text} size="large" />
            <Text style={styles.messageText}>{category?.source === 'files' ? 'Dateien werden gesucht…' : 'Wird geladen…'}</Text>
          </View>
        )}

        {!current && error && (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Das hat nicht geklappt</Text>
            <Text style={styles.messageText}>{error}</Text>
            <AppButton title="Erneut versuchen" onPress={loadMore} />
          </View>
        )}

        {!current && !error && !isWaiting && (
          <View style={styles.message}>
            <Icon name="check" size={56} color={colors.keep} />
            <Text style={styles.messageTitle}>{items.length === 0 && trash.length === 0 ? 'Hier ist nichts' : 'Alles durchgesehen'}</Text>
            {trash.length > 0 && (
              <AppButton title={`Papierkorb ansehen (${trash.length})`} color={colors.delete} onPress={() => setIsTrashOpen(true)} />
            )}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <RoundButton icon="trash" label="Löschen" color={colors.delete} disabled={!current} onPress={() => topCard.current?.swipe('trash')} />
        <RoundButton icon="undo" label="Rückgängig" color={colors.textMuted} small disabled={index === 0} onPress={undo} />
        <RoundButton icon="check" label="Behalten" color={colors.keep} disabled={!current} onPress={() => topCard.current?.swipe('keep')} />
      </View>

      <TrashSheet
        visible={isTrashOpen}
        items={trash}
        isDeleting={isDeleting}
        canDelete={!isLoading}
        onRestore={restore}
        onDelete={confirmDelete}
        onClose={() => setIsTrashOpen(false)}
      />
    </SafeAreaView>
  );
}

type RoundButtonProps = { icon: IconName; label: string; color: string; small?: boolean; disabled: boolean; onPress: () => void };

function RoundButton({ icon, label, color, small, disabled, onPress }: RoundButtonProps) {
  const size = small ? 50 : 68;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2, borderColor: color, opacity: disabled ? 0.3 : pressed ? 0.6 : 1 },
      ]}
    >
      <Icon name={icon} size={small ? 22 : 30} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16, paddingVertical: 8, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  counter: { color: colors.textMuted, fontSize: 13 },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.delete },
  badgeText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  deck: { flex: 1 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  messageTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  messageText: { color: colors.textMuted, fontSize: 15, textAlign: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 },
  round: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, backgroundColor: colors.surface },
});
