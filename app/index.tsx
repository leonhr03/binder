import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProgressBar from '../components/progressBar';
import DirectoryCard from '../components/directoryCard';
import { requestMediaPermission, type MediaPermission } from '../helpers/mediaLibrary';
import { bytesToGB, getDiskSpace, getMediaSize, type DiskSpace } from '../helpers/storage';
import { Link, router } from 'expo-router';

type Category = { title: string; color: string; mediaType: 'photo' | 'video' };

const categories: Category[] = [
  { title: 'Bilder', color: '#4F7DF3', mediaType: 'photo' },
  { title: 'Videos', color: '#E5484D', mediaType: 'video' },
];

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
      for (const cat of categories) {
        await getMediaSize(cat.mediaType, (bytes) => setSizes((prev) => ({ ...prev, [cat.title]: bytes })));
      }
    } catch (error) {
      console.warn('[Start] Mediengröße konnte nicht geladen werden:', error);
    }
  }, []);

  useEffect(() => {
    try {
      setDisk(getDiskSpace());
    } catch (error) {
      console.warn('[Start] Speicher konnte nicht gelesen werden:', error);
    }
    loadMedia();
  }, [loadMedia]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && permission && !permission.granted && !permission.canAskAgain) loadMedia();
    });
    return () => sub.remove();
  }, [permission, loadMedia]);

  const volumeText = (title: string) => {
    const bytes = sizes[title];
    return bytes == null ? '…' : formatGB(bytesToGB(bytes));
  };

  const handlePermissionPress = () => {
    if (permission?.canAskAgain) loadMedia();
    else Linking.openSettings();
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#0D0E11', padding: 16, gap: 10 }}>
      <Text style={styles.heading}>Ausmisten</Text>

      <View style={styles.volumeCard}>
        <Text style={styles.volumeHeading}>Speicher belegt</Text>

        <Text style={styles.volumeText}>
          {disk ? `${formatGB(disk.usedGB)} GB von ${formatGB(disk.totalGB)} GB` : '…'}
        </Text>

        <ProgressBar progress={disk ? disk.usedGB / disk.totalGB : 0} color={"#fff"} />
      </View>

      <Text style={styles.subHeading}>Deine Dateien</Text>

      {permission && !permission.granted && (
        <View style={styles.permissionCard}>
          <Text style={styles.hint}>Ausmisten braucht Zugriff auf deine Fotos und Videos.</Text>
          <Pressable style={styles.permissionButton} onPress={handlePermissionPress}>
            <Text style={styles.permissionButtonText}>
              {permission.canAskAgain ? 'Zugriff erlauben' : 'Einstellungen öffnen'}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={styles.grid}>
        <DirectoryCard title="Bilder" short="Bil" color="#4F7DF3" volume={volumeText('Bilder')} onPress={() => router.push({ pathname: '/swipen', params: { type: 'photo' } })} />
        <DirectoryCard title="Videos" short="Vid" color="#E5484D" volume={volumeText('Videos')} onPress={() => router.push({ pathname: '/swipen', params: { type: 'video' } })} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  subHeading: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  hint: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },
  permissionCard: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
  permissionButton: { paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: '#4F7DF3' },
  permissionButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  volumeCard: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
  volumeText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  volumeHeading: { color: '#fff', fontSize: 16, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginTop: 6 },
});
