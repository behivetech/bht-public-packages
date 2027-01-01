/** One argument of `classNames`: what it contributes to the class list. */
export type ClassValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | ClassDictionary
  | ClassArray;

/** An object whose keys are class names, kept when their value is truthy. */
export interface ClassDictionary {
  [className: string]: unknown;
}

/** A list of class values, nested as deep as needed. */
export type ClassArray = ClassValue[];

const objectToString = Object.prototype.toString;
const hasOwn = Object.prototype.hasOwnProperty;

/** Joins `next` to `joined` with one space, skipping an empty `next`. */
const append = (joined: string, next: string): string => {
  let result = joined;

  if (next) {
    result = joined ? `${joined} ${next}` : next;
  }

  return result;
};

/** Whether an object brings its own `toString` (not `Object`'s, and not a built-in one). */
const hasCustomToString = (value: object): boolean =>
  value.toString !== objectToString &&
  !value.toString.toString().includes("[native code]");

/** The class string one truthy value contributes. */
const parseValue = (value: ClassValue): string => {
  let result = "";

  if (typeof value === "string" || typeof value === "number") {
    result = String(value);
  } else if (Array.isArray(value)) {
    result = classNames(...value);
  } else if (typeof value === "object" && value !== null) {
    if (hasCustomToString(value)) {
      result = value.toString();
    } else {
      Object.keys(value).forEach((key) => {
        if (hasOwn.call(value, key) && (value as ClassDictionary)[key]) {
          result = append(result, key);
        }
      });
    }
  }

  return result;
};

/**
 * Builds a class string from strings, numbers, arrays (nested to any depth)
 * and objects whose keys are kept when their value is truthy. Falsy arguments
 * are ignored, and nothing is de-duplicated or trimmed. Its output is the same
 * as the `classnames` package's for the same arguments, which this replaces.
 *
 * @param args The class values to join
 * @returns The class names, separated by single spaces
 */
export const classNames = (...args: ClassValue[]): string =>
  args.reduce<string>(
    (joined, value) => (value ? append(joined, parseValue(value)) : joined),
    "",
  );
