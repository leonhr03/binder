import { Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library/legacy';
import type { MediaCategory } from './categories';

export type MediaAsset = MediaLibrary.Asset;

export type MediaPage = {
  assets: MediaAsset[];
  endCursor: string;
  hasNextPage: boolean;
  totalCount: number;
};

const PAGE_SIZE = 100;

export type MediaPermission = {
  granted: boolean;
  /** false = System zeigt keinen Dialog mehr, nur noch über die Einstellungen änderbar */
  canAskAgain: boolean;
};

/**
 * Fragt die Berechtigung an (zeigt den System-Dialog, falls noch möglich).
 * Wirft nicht – bei Fehlern wird geloggt und "nicht erlaubt" zurückgegeben.
 */
export async function requestMediaPermission(): Promise<MediaPermission> {
  try {
    const current = await MediaLibrary.getPermissionsAsync();
    if (current.granted) return { granted: true, canAskAgain: true };

    const result = await MediaLibrary.requestPermissionsAsync();
    return { granted: result.granted, canAskAgain: result.canAskAgain };
  } catch (error) {
    console.warn('[MediaLibrary] Berechtigung konnte nicht angefragt werden:', error);
    return { granted: false, canAskAgain: false };
  }
}

/**
 * Lädt eine Seite Fotos/Videos (neueste zuerst).
 * Für die nächste Seite den `endCursor` der vorherigen Seite als `after` übergeben.
 */
export async function loadMediaPage(category: MediaCategory, after?: string): Promise<MediaPage> {
  const options: MediaLibrary.AssetsOptions = {
    mediaType: category.mediaType,
    sortBy: [MediaLibrary.SortBy.creationTime],
    first: PAGE_SIZE,
    after,
  };

  if (category.screenshotsOnly) {
    if (Platform.OS === 'ios') {
      options.mediaSubtypes = ['screenshot'];
    } else {
      // Android kennt keinen Screenshot-Typ, dort liegen sie in einem eigenen Album
      const album = await MediaLibrary.getAlbumAsync('Screenshots');
      if (!album) return { assets: [], endCursor: '', hasNextPage: false, totalCount: 0 };
      options.album = album;
    }
  }

  const { assets, endCursor, hasNextPage, totalCount } = await MediaLibrary.getAssetsAsync(options);
  return { assets, endCursor, hasNextPage, totalCount };
}

/** Löscht alle markierten Assets auf einmal. Gibt true zurück, wenn erfolgreich. */
export async function deleteMediaAssets(assets: MediaAsset[]): Promise<boolean> {
  if (assets.length === 0) return true;
  return MediaLibrary.deleteAssetsAsync(assets);
}

/**
 * Liefert eine URI, die <Image> sicher anzeigen kann.
 * iOS gibt in `asset.uri` ein `ph://…` zurück – `localUri` ist dagegen ein normaler `file://`-Pfad.
 */
export async function getDisplayUri(asset: MediaAsset): Promise<string> {
  try {
    const info = await MediaLibrary.getAssetInfoAsync(asset);
    return info.localUri ?? asset.uri;
  } catch (error) {
    console.warn('[MediaLibrary] Asset-Info konnte nicht geladen werden:', error);
    return asset.uri;
  }
}
