import {
  type Account,
  type EntitySharing,
  type EntityTypeDefinition,
  shareLevelOf,
} from '@ismou-workspace/contracts';

/** The level of the other type's share (`extraLevel`): no id a type may declare. */
export const EXTRA_LEVEL = '@extra';

/** What one holds on the things shared: a level of the type, `custom`, or `EXTRA_LEVEL`. */
export type Level = string;

/** One thing being shared, and who reaches it. */
export interface Shared {
  definition: EntityTypeDefinition;
  sharing: EntitySharing;
  /** The share of the other type on it (`extraLevel`). */
  extra?: EntitySharing | undefined;
}

export interface Person {
  account: Account;
  /** `mixed`: not the same level on every thing. */
  level: Level | 'mixed';
  /** Set when the access comes from what holds the thing; `null` when it can't be named. */
  inherited?: EntitySharing['inherited'][number]['from'];
}

/** The level of one account's own share of one thing; none without. */
function directLevel({ definition, sharing, extra }: Shared, accountId: string): Level | undefined {
  const share = sharing.shares.find((entry) => entry.account.id === accountId);
  if (share) return shareLevelOf(definition, share.permissions);
  return extra?.shares.some((entry) => entry.account.id === accountId) ? EXTRA_LEVEL : undefined;
}

const same = (levels: readonly (Level | undefined)[]): Level | 'mixed' => {
  const [first] = levels;
  return first && levels.every((level) => level === first) ? first : 'mixed';
};

/**
 * Everyone reaching the things, once each: those sharing them directly, in the order they come,
 * then those who only reach them through what holds them.
 */
export function sharedPeople(things: readonly Shared[]): Person[] {
  const direct = new Map<string, Account>();
  for (const { sharing, extra } of things) {
    for (const { account } of [...sharing.shares, ...(extra?.shares ?? [])]) {
      direct.set(account.id, account);
    }
  }
  const inherited = new Map<string, Person>();
  for (const { sharing } of things) {
    for (const { account, from } of sharing.inherited) {
      if (direct.has(account.id) || inherited.has(account.id)) continue;
      const levels = things.map((thing) => {
        const entry = thing.sharing.inherited.find((one) => one.account.id === account.id);
        return entry && shareLevelOf(thing.definition, entry.permissions);
      });
      inherited.set(account.id, { account, level: same(levels), inherited: from });
    }
  }
  return [
    ...[...direct.values()].map((account) => ({
      account,
      level: same(things.map((thing) => directLevel(thing, account.id))),
    })),
    ...inherited.values(),
  ];
}
