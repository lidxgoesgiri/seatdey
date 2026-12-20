import { Fragment, type ReactNode } from "react";

/**
 * Fills `{name}` placeholders like formatTemplate, but a value may be an element (a mark, a number in mono), so each
 * locale keeps its own word order around it. A value that wasn't passed leaves its placeholder in place.
 */
export function fillTemplate(template: string, vars: Record<string, ReactNode>): ReactNode[] {
  // A capturing split alternates text (even indexes) and placeholder names (odd indexes).
  return template
    .split(/\{(\w+)\}/)
    .map((piece, i) => (i % 2 === 0 ? piece : <Fragment key={i}>{vars[piece] === undefined ? `{${piece}}` : vars[piece]}</Fragment>));
}
