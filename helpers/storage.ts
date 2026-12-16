import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library/legacy';

const BYTES_PER_GB = 1024 ** 3;
const PAGE_SIZE = 200;
const CONCURRENCY = 20;

export type DiskSpace = { usedGB: number; totalGB: number };

export function bytesToGB(bytes: number): number {
  return bytes / BYTES_PER_GB;
}

/** Belegter und gesamter Gerätespeicher in GB. */
export function getDiskSpace(): DiskSpace {
  const total = Paths.totalDiskSpace;
  const free = Paths.availableDiskSpace;
  return { usedGB: bytesToGB(total - free), totalGB: bytesToGB(total) };
}

/** Dateigröße eines Assets in Bytes (0, wenn nicht ermittelbar, z. B. nur in iCloud). */
async function getAssetSize(asset: MediaLibrary.Asset): Promise<number> {
  try {
    let uri = asset.uri;
    // iOS liefert ph://-URIs → echte Datei-URI über getAssetInfoAsync holen
    if (!uri.startsWith('file://')) {
      const info = await MediaLibrary.getAssetInfoAsync(asset, { shouldDownloadFromNetwork: false });
      if (!info.localUri) return 0;
      uri = info.localUri;
    }
    return new File(uri).size ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Summiert die Größe aller Assets eines Typs in Bytes.
 * Läuft seitenweise durch die Mediathek; `onProgress` meldet den Zwischenstand.
 */
export async function getMediaSize(
  mediaType: 'photo' | 'video',
  onProgress?: (bytes: number) => void,
): Promise<number> {
  let total = 0;
  let after: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const page = await MediaLibrary.getAssetsAsync({ mediaType, first: PAGE_SIZE, after });

    for (let i = 0; i < page.assets.length; i += CONCURRENCY) {
      const sizes = await Promise.all(page.assets.slice(i, i + CONCURRENCY).map(getAssetSize));
      total += sizes.reduce((sum, s) => sum + s, 0);
    }

    onProgress?.(total);
    after = page.endCursor;
    hasNextPage = page.hasNextPage;
  }

  return total;
}
