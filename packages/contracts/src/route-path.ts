type PathParameterNames<Pattern extends string> =
  Pattern extends `${string}:${infer Name}/${infer Rest}`
    ? Name | PathParameterNames<`/${Rest}`>
    : Pattern extends `${string}:${infer Name}`
      ? Name
      : never;

export type PathParameters<Pattern extends string> = Record<PathParameterNames<Pattern>, string>;

/** Turns a route pattern (`/api/apps/:appId`) into a concrete, encoded path. */
export function fillPath<Pattern extends string>(
  pattern: Pattern,
  parameters: PathParameters<Pattern>,
): string {
  const values = parameters as Record<string, string>;
  return pattern.replace(/:([A-Za-z]+)/g, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Missing path parameter "${name}".`);
    return encodeURIComponent(value);
  });
}
