import { describe, expect, it } from 'vitest';
import { formatAvatarReference, parseAvatarReference } from '../../src/entities/avatar.entity.ts';

const publicUrl = (fileId: string) => `http://core.test/files/${fileId}`;

describe('avatar references', () => {
  it('round-trips a generated avatar', () => {
    const avatar = { kind: 'generated', seed: crypto.randomUUID() } as const;
    expect(parseAvatarReference(formatAvatarReference(avatar), publicUrl)).toEqual(avatar);
  });

  it('round-trips an uploaded image and resolves its URL', () => {
    const fileId = crypto.randomUUID();
    const reference = formatAvatarReference({ kind: 'file', fileId, url: publicUrl(fileId) });
    expect(reference).toBe(`file:${fileId}`);
    expect(parseAvatarReference(reference, publicUrl)).toEqual({
      kind: 'file',
      fileId,
      url: publicUrl(fileId),
    });
  });

  it('rejects malformed references', () => {
    expect(() => parseAvatarReference('generated:not-a-uuid', publicUrl)).toThrow();
  });
});
