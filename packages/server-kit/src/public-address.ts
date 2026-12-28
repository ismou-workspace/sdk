import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import type { LookupFunction } from 'node:net';
import ipaddr from 'ipaddr.js';

/* Which addresses a server may reach for a client: the Internet's, never its own network's. */

/** Whether an address is one of the Internet's: never this server's, its network's or a reserved one. */
export function isPublicAddress(address: string): boolean {
  try {
    return ipaddr.process(address).range() === 'unicast';
  } catch {
    return false;
  }
}

/** Whether a URL's host is an address written out that isn't public (a name is told once resolved). */
export function isPrivateLiteral(hostname: string): boolean {
  const literal = hostname.replace(/^\[|\]$/g, '');
  return ipaddr.isValid(literal) && !isPublicAddress(literal);
}

/**
 * A lookup giving only the addresses `accepts` takes: what a request connects to is what was
 * checked. A name with none fails with `EACCES`.
 */
export function createCheckedLookup(
  accepts: (address: string) => boolean,
  resolve: LookupFunction = dnsLookup as LookupFunction,
): LookupFunction {
  return (hostname, options, callback) => {
    const answer = (error: NodeJS.ErrnoException | null, resolved: unknown) => {
      if (error) {
        callback(error, '', 0);
        return;
      }
      const allowed = (resolved as LookupAddress[]).filter((entry) => accepts(entry.address));
      if (allowed.length === 0) {
        callback(Object.assign(new Error('Not a public address.'), { code: 'EACCES' }), '', 0);
        return;
      }
      if ((options as { all?: boolean }).all) {
        (callback as unknown as (error: null, addresses: LookupAddress[]) => void)(null, allowed);
      } else {
        const [first] = allowed;
        callback(null, first?.address ?? '', first?.family ?? 4);
      }
    };
    resolve(hostname, { ...options, all: true }, answer as Parameters<LookupFunction>[2]);
  };
}
