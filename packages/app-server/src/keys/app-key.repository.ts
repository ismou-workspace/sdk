import { generateKeyPairSync, randomUUID } from 'node:crypto';
import {
  APP_KEY_ALGORITHM,
  type AppPublicKey,
  AppPublicKeySchema,
} from '@ismou-workspace/contracts';
import { importJWK, type JWK } from 'jose';
import type { PlatformDatabase } from '../platform.tables.ts';
import { appKeys } from './app-key.entity.ts';

/** The app's signing key: the private part signs, the public part goes in the manifest. */
export interface AppKey {
  kid: string;
  /** Signs the app's client assertions. */
  privateKey: CryptoKey;
  publicJwk: AppPublicKey;
}

function generatePrivateJwk(): JWK {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return privateKey.export({ format: 'jwk' }) as JWK;
}

export function createAppKeyRepository(database: PlatformDatabase) {
  return {
    /** The app's key, generated and stored on first use. */
    async findOrCreate(): Promise<AppKey> {
      const stored = database.select().from(appKeys).get();
      const row = stored ?? { kid: randomUUID(), privateJwk: generatePrivateJwk() };
      if (!stored)
        database
          .insert(appKeys)
          .values({ ...row, createdAt: new Date() })
          .run();
      const { kid, privateJwk } = row;
      const { kty, crv, x, y } = privateJwk;
      return {
        kid,
        privateKey: (await importJWK(privateJwk, APP_KEY_ALGORITHM)) as CryptoKey,
        // Only the public members: the schema refuses anything else.
        publicJwk: AppPublicKeySchema.parse({
          kty,
          crv,
          x,
          y,
          kid,
          alg: APP_KEY_ALGORITHM,
          use: 'sig',
        }),
      };
    },
  };
}

export type AppKeyRepository = ReturnType<typeof createAppKeyRepository>;
