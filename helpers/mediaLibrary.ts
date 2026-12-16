import * as MediaLibrary from 'expo-media-library/legacy';

export type MediaAsset = MediaLibrary.Asset;

export type MediaPage = {
  assets: MediaAsset[];
  endCursor: string;
  hasNextPage: boolean;
};

const PAGE_SIZE = 50;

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
export async function loadMediaPage(
  after?: string,
  pageSize: number = PAGE_SIZE,
  mediaType: MediaLibrary.MediaTypeValue[] = [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video],
): Promise<MediaPage> {
  const page = await MediaLibrary.getAssetsAsync({
    mediaType,
    sortBy: [MediaLibrary.SortBy.creationTime],
    first: pageSize,
    after,
  });

  return {
    assets: page.assets,
    endCursor: page.endCursor,
    hasNextPage: page.hasNextPage,
  };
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
