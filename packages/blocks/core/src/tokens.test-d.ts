/**
 * Type tests for the token object: `tsc --noEmit` (the package's `check-types`) fails when an
 * `@ts-expect-error` line stops being an error, so each line below asserts one rule of the contract
 * (section 6.1). Nothing here runs.
 */
import { tokens, type Token } from "./tokens";

/** A token of the right kind and path type-checks. */
export const accepted: [
  Token<"color">,
  Token<"length">,
  Token<"font">,
  Token<"tracking">,
  Token<"duration">,
  Token<"easing">,
  Token<"number">,
  Token<"weight">,
  Token<"shadow">,
] = [
  tokens.color.onPrimary,
  tokens.spacing[4],
  tokens.type.labelLarge.font,
  tokens.type.labelLarge.tracking,
  tokens.motion.durationShort2,
  tokens.motion.easingStandard,
  tokens.state.hoverOpacity,
  tokens.type.labelLarge.weight,
  tokens.elevation.level2,
];

// @ts-expect-error a token name that does not exist is a type error
export const unknownRole = tokens.color.notARole;

// @ts-expect-error neither does a group that does not exist
export const unknownGroup = tokens.colour.primary;

// @ts-expect-error a spacing token is not a color
export const wrongKind: Token<"color"> = tokens.spacing[2];

// @ts-expect-error a duration is not a length
export const wrongKindToo: Token<"length"> = tokens.motion.durationShort2;

// @ts-expect-error a shadow is not a color
export const shadowAsColor: Token<"color"> = tokens.elevation.level1;

// @ts-expect-error the legacy aliases are not exposed (a block uses the roles)
export const legacyAlias = tokens.color.textBody;
