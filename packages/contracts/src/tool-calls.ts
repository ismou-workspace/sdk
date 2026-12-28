import { z } from 'zod';
import { EntityIdSchema, ProviderEntitySchema } from './entities.ts';
import { ToolNameSchema } from './entity-tools.ts';

const target = {
  /** With `target: "entity"`. */
  entity: EntityIdSchema.optional(),
  /** With `target: "parent"`; left out: at the top of the owner's, where the type allows it. */
  parent: EntityIdSchema.optional(),
};

/**
 * Core → provider: `POST APP_PROTOCOL_PATHS.providedTool`, with a provider token. JSON; or, for a
 * tool with `files`, multipart: this in the part `TOOL_CALL_PART`, the files after it.
 */
export const ToolCallSchema = z.strictObject({
  ...target,
  input: z.record(z.string(), z.json()),
  /** The person agreed to what a first answer asked for (`error.needs`). */
  confirmed: z.literal(true).optional(),
});
export type ToolCall = z.infer<typeof ToolCallSchema>;

export const TOOL_CALL_PART = 'call';
export const TOOL_FILE_PART = 'file';

/** Another call of a tool of the same type, at the same provider and owner. */
export const ToolUndoSchema = z.strictObject({
  tool: ToolNameSchema,
  ...target,
  input: z.record(z.string(), z.json()),
});
export type ToolUndo = z.infer<typeof ToolUndoSchema>;

/** Provider → core. */
export const ToolResultSchema = z.strictObject({
  /** The entity as it is now: made, changed. */
  entity: ProviderEntitySchema.optional(),
  /** The call that reverses this one. */
  undo: ToolUndoSchema.optional(),
  /** What the model should know besides, in English. */
  message: z.string().trim().max(500).optional(),
});
export type ToolResult = z.infer<typeof ToolResultSchema>;
