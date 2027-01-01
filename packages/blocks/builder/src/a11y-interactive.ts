import { INTERACTIVE_ROLES } from "@behivetech/blocks.core/build";
import type { NodeFacts } from "./a11y-facts.js";
import { isNode } from "./native-pieces.js";

/** Whether a role is one a person operates (contract 7.4). */
export const isInteractive = (role: unknown): boolean =>
  typeof role === "string" && INTERACTIVE_ROLES.includes(role);

/** Whether the node restyles while pressed (`states.pressed`, or the `native` hatch's): it responds to a press. */
export const respondsToPress = (node: NodeFacts): boolean =>
  isNode(node.states.pressed) ||
  (isNode(node.native.states) && isNode(node.native.states.pressed));
