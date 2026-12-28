import type { ProviderEntity } from '@ismou-workspace/contracts';
import { FieldError, NeedsError } from '@ismou-workspace/server-kit';
import { HTTPException } from 'hono/http-exception';
import type { ProviderCall, Providers, ToolContext } from '../../src/providers/provider.routes.ts';
import { NoteSchema } from './note-types.ts';
import { APP_URL, testAccount } from './test-platform.ts';

/** A note in `f1`, a bridge-like provider with every option, recording what reaches its tools. */
export function createToolProvider() {
  const calls: { tool: string; call: ProviderCall; context: ToolContext }[] = [];
  const note = (id: string, text: string, parentId = 'f1'): ProviderEntity => ({
    id,
    parentId,
    url: `${APP_URL}/notes/${id}`,
    createdAt: null,
    updatedAt: null,
    data: { text },
  });
  const run = (tool: string, call: ProviderCall, context: ToolContext) => {
    calls.push({ tool, call, context });
    return NoteSchema.partial().parse(context.input);
  };
  const providers: Providers = {
    'notes.folder': {
      list: async () => [],
      read: async () => Promise.reject(new HTTPException(404)),
    },
    'notes.note': {
      list: async () => [note('n1', 'In f1')],
      read: async (call, id) => {
        if (id !== 'n1' || call.ownerId !== testAccount.id) throw new HTTPException(404);
        return note('n1', 'In f1');
      },
      contains: async (_call, ancestor) => ancestor.id === 'f1',
      writable: () => false,
      places: () => [
        { id: 'work', name: 'Work', icon: '/icons/work.svg', writable: false, available: true },
      ],
      tools: {
        add: async (call, context) => {
          const { text = '' } = run('add', call, context);
          const entity = note('n2', text, context.parentId ?? 'f1');
          return { entity, undo: { tool: 'bin', entity: entity.id, input: {} } };
        },
        rename: async (call, context) => {
          const { text = '' } = run('rename', call, context);
          if (text === 'guests' && !context.confirmed) {
            throw new NeedsError('invite', 'It has guests.');
          }
          if (text === 'field') throw new FieldError({ text: 'No.' });
          return { entity: note('n1', text) };
        },
        bin: async (call, context) => {
          run('bin', call, context);
          return {};
        },
        tidy: async (call, context) => {
          run('tidy', call, context);
          return { message: 'Tidied.' };
        },
        attach: async (call, context) => {
          run('attach', call, context);
          return {};
        },
      },
    },
  };
  return { providers, calls };
}
