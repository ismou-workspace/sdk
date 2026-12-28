/** Something a page does against the design system's rules (the audits, 3.7 of the design). */
export interface Fault {
  rule: 'radius' | 'contrast' | 'text-size' | 'target' | 'ink';
  /** The element, as one would look for it. */
  element: string;
  expected: string;
  found: string;
}
