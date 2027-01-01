import { classNames } from "./class-names.js";

/** Options of `getClassName`. */
export interface GetClassNameProps {
  /** className prop generally passed in from the parent component */
  className?: string;
  /**
   * Modifiers of the root element, by name. A modifier whose value is true adds
   * `<rootClass>--<name>` (or the CSS module's name for it); a false or missing
   * value adds nothing.
   */
  modifiers?: { [key: string]: boolean | undefined };
  /** className for the component */
  rootClass: string;
  /** A CSS module's class map: each BEM name is looked up here first and kept as written when it is not there */
  styles?: { [key: string]: string };
}

/** Same options under the name the package has always exported. */
export type IGetClassNameProps = GetClassNameProps;

/** Builds the class name of a child element from its kebab-case name. */
export type GetChildClass = (childClassName: string) => string;

/**
 * Builds the BEM class names of a component: its root class (with the parent's
 * `className` first, then the active modifiers, then the block itself) and a
 * function for the classes of its child elements. With a CSS module's `styles`,
 * each name is swapped for the module's generated one when it has one.
 *
 * @param props The block name, optional modifiers, parent className and CSS module map
 * @returns The root class string and the child class builder
 */
export const getClassName = ({
  className,
  modifiers = {},
  rootClass,
  styles = {},
}: GetClassNameProps): [string, GetChildClass] => {
  const resolve = (classKey: string): string => styles[classKey] || classKey;

  const activeModifiers = Object.keys(modifiers).reduce<
    Record<string, boolean>
  >((resolved, modKey) => {
    resolved[resolve(`${rootClass}--${modKey}`)] = modifiers[modKey] ?? false;

    return resolved;
  }, {});

  const getChildClass: GetChildClass = (childClassName) =>
    resolve(`${rootClass}__${childClassName}`);

  return [
    classNames(className, activeModifiers, resolve(rootClass)),
    getChildClass,
  ];
};
