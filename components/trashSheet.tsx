import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppButton from './appButton';
import Icon from './icon';
import { ItemThumbnail } from './itemPreview';
import { formatBytes, type SwipeItem } from '../helpers/items';
import { colors, radius } from '../helpers/theme';

type Props = {
  visible: boolean;
  items: SwipeItem[];
  isDeleting: boolean;
  /** false, solange noch Einträge nachgeladen werden */
  canDelete: boolean;
  onRestore: (item: SwipeItem) => void;
  onDelete: () => void;
  onClose: () => void;
};

export default function TrashSheet({ visible, items, isDeleting, canDelete, onRestore, onDelete, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const bytes = items.reduce((sum, item) => sum + (item.source === 'files' ? item.size : 0), 0);
  const close = () => {
    if (!isDeleting) onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Papierkorb schließen" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Papierkorb</Text>
        <Text style={styles.subtitle}>
          {items.length === 0
            ? 'Noch nichts zum Löschen markiert.'
            : `${items.length} ${items.length === 1 ? 'Element' : 'Elemente'}${bytes ? ` · ${formatBytes(bytes)}` : ''} – antippen zum Behalten`}
        </Text>

        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={3}
          style={styles.grid}
          columnWrapperStyle={styles.gridGap}
          contentContainerStyle={styles.gridGap}
          renderItem={({ item }) => (
            <Pressable
              style={styles.tile}
              disabled={isDeleting}
              onPress={() => onRestore(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.name} behalten`}
            >
              <View style={styles.thumb}>
                <ItemThumbnail item={item} />
                <View style={styles.remove}><Icon name="close" size={12} strokeWidth={3} /></View>
              </View>
              {item.source === 'files' && <Text style={styles.name} numberOfLines={1} ellipsizeMode="middle">{item.name}</Text>}
            </Pressable>
          )}
        />

        <AppButton
          title={isDeleting ? 'Wird gelöscht…' : 'Endgültig löschen'}
          color={colors.delete}
          disabled={isDeleting || !canDelete || items.length === 0}
          onPress={onDelete}
        />
        <AppButton title="Schließen" disabled={isDeleting} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { height: '70%', padding: 16, gap: 10, backgroundColor: colors.surface, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 14 },
  grid: { flex: 1 },
  gridGap: { gap: 8 },
  tile: { width: '31.5%', gap: 4 },
  thumb: { aspectRatio: 1, borderRadius: radius.small, overflow: 'hidden', backgroundColor: colors.surfaceRaised },
  remove: { position: 'absolute', top: 5, right: 5, padding: 5, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)' },
  name: { color: colors.textMuted, fontSize: 11 },
});
