import { type Entity, isOwnProvider, type ProviderSummary } from '@ismou-workspace/contracts';

/** Where things are kept, as "Save to", "Move to", filters and marks show it. */
export interface EntitySource {
  /** `<providerId>`, or `<providerId>:<placeId>`: what addresses and settings hold. */
  key: string;
  providerId: string;
  placeId: string | null;
  name: string;
  iconUrl: string;
  writable: boolean;
  available: boolean;
}

/** The account's own sources: consented, active, in the apps' order; a source per place. */
export function sourcesOf(providers: readonly ProviderSummary[]): EntitySource[] {
  return providers.filter(isOwnProvider).flatMap((provider): EntitySource[] => {
    const { id: providerId, name, iconUrl, writable, available, places } = provider;
    if (!places) {
      return [{ key: providerId, providerId, placeId: null, name, iconUrl, writable, available }];
    }
    return places.map(
      (place): EntitySource => ({
        key: `${providerId}:${place.id}`,
        providerId,
        placeId: place.id,
        name: place.name,
        iconUrl: place.iconUrl,
        writable: writable && place.writable,
        available: available && place.available,
      }),
    );
  });
}

/** The source an entity is in; none for what only reaches the account through a share. */
export function sourceOf(
  entity: Pick<Entity, 'providerId' | 'place'>,
  sources: readonly EntitySource[],
): EntitySource | undefined {
  return sources.find(
    (source) => source.providerId === entity.providerId && source.placeId === entity.place,
  );
}

/** Whether a source is this app's own server: no mark, "On your server". */
export function isHomeSource(source: EntitySource, appId: string): boolean {
  return source.providerId === appId;
}
