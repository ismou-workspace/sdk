import { z } from 'zod';
import { EntityViewSchema } from './entity-view.ts';

/* Tools: what Artemis can do with a type. See docs/architecture/entities/tools.md. */

export const TOOL_EFFECTS = ['change', 'trash', 'send', 'invite', 'share', 'destroy'] as const;
export const ToolEffectSchema = z.enum(TOOL_EFFECTS);
export type ToolEffect = z.infer<typeof ToolEffectSchema>;

/** What a call names: an entity of the type, a parent to act in, or nothing. */
export const TOOL_TARGETS = ['entity', 'parent', 'none'] as const;
export type ToolTarget = (typeof TOOL_TARGETS)[number];

export const MAX_TOOLS_PER_TYPE = 20;

/** `create_folder`: the model sees `drive_create_folder`. */
export const ToolNameSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,39}$/, 'Expected lowercase words joined by underscores');

/** Names the core adds to a tool's input for the model: a tool's own input takes none of them. */
export const RESERVED_TOOL_FIELDS = ['ref', 'parent', 'provider', 'files'] as const;

export const EntityToolSchema = z.strictObject({
  /** For the model, in English: when to use it, what it does. */
  description: z.string().trim().min(1).max(500),
  /** The JSON Schema of its input: an object. */
  input: z.record(z.string(), z.json()),
  /** A permission of the type. */
  permission: z.string().min(1).max(40),
  target: z.enum(TOOL_TARGETS),
  effect: ToolEffectSchema,
  /** Drawn over the input. Left out: the target's own card. */
  preview: EntityViewSchema.optional(),
  /** Files it takes, sent as multipart parts named `file`. */
  files: z.strictObject({ min: z.int().min(0).max(1), max: z.int().min(1).max(10) }).optional(),
  /** The tool of the same type keeping the same input as a draft: the Edit button runs it. */
  editWith: ToolNameSchema.optional(),
});
export type EntityTool = z.infer<typeof EntityToolSchema>;

/** A tool in a person's words. */
export const ToolMessagesSchema = z.object({
  /** Reads as a permission: "Move events". */
  name: z.string().trim().min(1).max(80),
  /** Reads as a trace, `{title}` the thing's title: "Moved “{title}”". */
  done: z.string().trim().min(1).max(120),
});
export type ToolMessages = z.infer<typeof ToolMessagesSchema>;

/** `calendar.event`, `schedule` → `calendar_schedule`. */
export function modelToolName(typeId: string, tool: string): string {
  return `${typeId.slice(0, typeId.indexOf('.')).replaceAll('-', '_')}_${tool}`;
}
