import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import AppButton from '../components/appButton';
import DirectoryCard from '../components/directoryCard';
import ProgressBar from '../components/progressBar';
import { categories, categoryKeys, getCategory, type Category, type CategoryKey } from '../helpers/categories';
import { hasFullStorageAccess, openFullStorageSettings, pickFolder, supportsFullStorage } from '../helpers/files';
import { requestMediaPermission, type MediaPermission } from '../helpers/mediaLibrary';
import { bytesToGB, getDiskSpace, getMediaSize, type DiskSpace } from '../helpers/storage';
import { colors, radius } from '../helpers/theme';

const isAvailable = (category: Category) =>
  !(category.source === 'files' && category.androidOnly && Platform.OS !== 'android');

const visibleKeys = categoryKeys.filter((key) => isAvailable(categories[key]));
const mediaKeys = visibleKeys.filter((key) => categories[key].source === 'media');
const fileKeys = visibleKeys.filter((key) => categories[key].source === 'files');

const formatGB = (gb: number) => gb.toFixed(1).replace('.', ',');

export default function StartScreen() {
  const [disk, setDisk] = useState<DiskSpace | null>(null);
  const [sizes, setSizes] = useState<Record<string, number | null>>({});
  const [permission, setPermission] = useState<MediaPermission | null>(null);

  const loadMedia = useCallback(async () => {
    const result = await requestMediaPermission();
    setPermission(result);
    if (!result.granted) return;

    try {
      for (const mediaType of ['photo', 'video'] as const) {
        await getMediaSize(mediaType, (bytes) => setSizes((prev) => ({ ...prev, [mediaType]: bytes })));
      }
    } catch (error) {
      console.warn('[Start] Mediengröße konnte nicht geladen werden:', error);
    }
  }, []);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  // Bei jeder Rückkehr neu lesen, damit gelöschte Dateien berücksichtigt sind
  useFocusEffect(
    useCallback(() => {
      try {
        setDisk(getDiskSpace());
      } catch (error) {
        console.warn('[Start] Speicher konnte nicht gelesen werden:', error);
      }
    }, []),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && permission && !permission.granted && !permission.canAskAgain) loadMedia();
    });
    return () => sub.remove();
  }, [permission, loadMedia]);

  const subtitle = (category: Category) => {
    if (category.source === 'files' || category.screenshotsOnly) return category.description;
    const bytes = sizes[category.mediaType];
    return bytes == null ? category.description : `${formatGB(bytesToGB(bytes))} GB`;
  };

  const openFiles = async (key: CategoryKey, alwaysPick?: boolean) => {
    if (supportsFullStorage && !alwaysPick) {
      if (hasFullStorageAccess()) {
        router.push({ pathname: '/swipen', params: { category: key } });
        return;
      }
      Alert.alert(
        'Zugriff auf Dateien',
        'Damit Ausmisten Downloads, Dokumente und andere Dateien findet, aktiviere in den Einstellungen „Zugriff auf alle Dateien“ für die App.',
        [
          { text: 'Abbrechen', style: 'cancel' },
          { text: 'Einstellungen', onPress: openFullStorageSettings },
        ],
      );
      return;
    }

    try {
      if (await pickFolder()) router.push({ pathname: '/swipen', params: { category: key } });
    } catch (error) {
      console.warn('[Start] Ordner konnte nicht geöffnet werden:', error);
      Alert.alert('Ordner konnte nicht geöffnet werden', 'Bitte versuche es mit einem anderen Ordner.');
    }
  };

  const openCategory = (key: CategoryKey) => {
    const category = getCategory(key);
    if (category?.source === 'files') openFiles(key, category.alwaysPick);
    else router.push({ pathname: '/swipen', params: { category: key } });
  };

  const renderCards = (keys: CategoryKey[]) => (
    <View style={styles.grid}>
      {keys.map((key) => (
        <DirectoryCard
          key={key}
          icon={categories[key].icon}
          title={categories[key].title}
          subtitle={subtitle(categories[key])}
          color={categories[key].color}
          onPress={() => openCategory(key)}
        />
      ))}
    </View>
  );

  const handlePermissionPress = () => {
    if (permission?.canAskAgain) loadMedia();
    else Linking.openSettings();
  };

  const usedShare = disk ? disk.usedGB / disk.totalGB : 0;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>Ausmisten</Text>

        <View style={styles.volumeCard}>
          <View style={styles.volumeRow}>
            <Text style={styles.volumeHeading}>Speicher belegt</Text>
            <Text style={styles.volumeHeading}>{disk ? `${Math.round(usedShare * 100)} %` : ''}</Text>
          </View>
          <Text style={styles.volumeText}>
            {disk ? `${formatGB(disk.usedGB)} GB` : '…'}
            {disk && <Text style={styles.volumeTotal}> von {formatGB(disk.totalGB)} GB</Text>}
          </Text>
          <ProgressBar progress={usedShare} color={usedShare > 0.9 ? colors.delete : colors.accent} />
        </View>

        {permission && !permission.granted && (
          <View style={styles.volumeCard}>
            <Text style={styles.hint}>Ausmisten braucht Zugriff auf deine Fotos und Videos.</Text>
            <AppButton
              title={permission.canAskAgain ? 'Zugriff erlauben' : 'Einstellungen öffnen'}
              color={colors.accent}
              onPress={handlePermissionPress}
            />
          </View>
        )}

        <Text style={styles.subHeading}>Fotos & Videos</Text>
        {renderCards(mediaKeys)}

        <Text style={styles.subHeading}>Dateien</Text>
        {!supportsFullStorage && (
          <Text style={styles.hint}>Wähle nach dem Antippen den Ordner, der durchsucht werden soll.</Text>
        )}
        {renderCards(fileKeys)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 48, gap: 14 },
  heading: { color: colors.text, fontSize: 32, fontWeight: '800' },
  subHeading: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 10 },
  hint: { color: colors.textMuted, fontSize: 14 },
  volumeCard: { padding: 18, gap: 12, borderRadius: radius.medium, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  volumeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  volumeHeading: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  volumeText: { color: colors.text, fontSize: 28, fontWeight: '700' },
  volumeTotal: { color: colors.textMuted, fontSize: 16, fontWeight: '500' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
});
