import { createSilentLogger } from '@ismou-workspace/server-kit';
import { describe, expect, it, vi } from 'vitest';
import { createAccountDeletionService } from '../../src/account-deletion/account-deletion.service.ts';

describe('account deletion', () => {
  it('signs the account out before the app drops what it owned', async () => {
    const order: string[] = [];
    const service = createAccountDeletionService({
      sessions: { deleteByAccount: (id) => void order.push(`sessions:${id}`) },
      onAccountDeleted: (id) => void order.push(`app:${id}`),
      logger: createSilentLogger(),
    });

    await service.forget('acc');

    expect(order).toEqual(['sessions:acc', 'app:acc']);
  });

  it('works without an app clean-up', async () => {
    const deleteByAccount = vi.fn();
    const service = createAccountDeletionService({
      sessions: { deleteByAccount },
      logger: createSilentLogger(),
    });

    await expect(service.forget('acc')).resolves.toBeUndefined();
    expect(deleteByAccount).toHaveBeenCalledWith('acc');
  });

  it('logs and rethrows a failing clean-up, so the core announces the deletion again', async () => {
    const logger = createSilentLogger();
    const error = vi.spyOn(logger, 'error');
    const failure = new Error('disk full');
    const service = createAccountDeletionService({
      sessions: { deleteByAccount: () => {} },
      onAccountDeleted: () => Promise.reject(failure),
      logger,
    });

    await expect(service.forget('acc')).rejects.toBe(failure);
    expect(error).toHaveBeenCalledOnce();
  });
});
