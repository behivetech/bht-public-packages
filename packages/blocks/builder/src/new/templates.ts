import {
  COMPONENT_FILE_ENDINGS,
  COMPONENT_NAME_PATTERN,
  RESERVED_COMPONENT_WORDS,
  ROOT_CLASS_PREFIX_PATTERN,
} from "../constants.js";

/** What `blockFiles` needs to write a component's files. */
export interface BlockTemplateOptions {
  /** The component's name in kebab-case (`status-chip`): the file names, and the component and block names derived from it. */
  readonly name: string;
  /** The prefix of the root class, written `<prefix>__<PascalName>` (`BHT` gives `BHT__StatusChip`); none gives the bare `StatusChip`. */
  readonly prefix?: string;
  /** Whether the component has a React Native renderer and its spec: false for a web-only package. */
  readonly native: boolean;
}

/** A component's file: its name and its text. */
export interface TemplateFile {
  readonly file: string;
  readonly text: string;
}

/**
 * `status-chip` as `StatusChip`. A part that starts with a digit follows an underscore (`heading-2` is `Heading_2`),
 * as the Handlebars helper of the generators writes it, so the files the generators still render from Handlebars
 * (the index and the example) name the same component.
 */
export const pascalCase = (name: string): string =>
  name
    .split("-")
    .map((word, index) =>
      /^[0-9]/.test(word) && index > 0
        ? `_${word}`
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join("");

/** `status-chip` as `statusChip`. */
export const camelCase = (name: string): string => {
  const pascal = pascalCase(name);

  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
};

/** A single-quoted string literal of `value`, with a backslash or a quote escaped. */
const quoted = (value: string): string =>
  `'${value.replace(/[\\']/g, "\\$&")}'`;

/**
 * Why `name` cannot be a component name, or undefined when it can: it is not kebab-case (so no path separator or `..`
 * reaches a file name), or its camelCase or PascalCase form is a reserved word or an identifier the templates declare
 * (the files would not compile). A generator asks it of the name it prompts for, so it refuses before writing anything.
 */
export const componentNameProblem = (name: string): string | undefined => {
  let problem: string | undefined;

  if (!COMPONENT_NAME_PATTERN.test(name)) {
    problem = `"${name}" is not a component name: use kebab-case, such as status-chip`;
  } else if (
    RESERVED_COMPONENT_WORDS.has(camelCase(name)) ||
    RESERVED_COMPONENT_WORDS.has(pascalCase(name))
  ) {
    problem = `"${name}" cannot be a component name: it would be ${camelCase(name)} or ${pascalCase(name)} in the code, which is a reserved word or a name the generated files use themselves; pick another, such as ${name}-box`;
  }

  return problem;
};

/**
 * Throws unless `options` can be written: the name passes `componentNameProblem` and the prefix is a plain identifier part
 * (it goes into a string in generated code). Every caller of `blockFiles` is held to it, the generators of this
 * repository included.
 */
const assertWritable = ({ name, prefix }: BlockTemplateOptions): void => {
  const problem = componentNameProblem(name);

  if (problem) {
    throw new Error(problem);
  }
  if (prefix !== undefined && !ROOT_CLASS_PREFIX_PATTERN.test(prefix)) {
    throw new Error(
      `"${prefix}" is not a root class prefix: use letters, digits and underscores, starting with a letter, such as BHT`,
    );
  }
};

const blockFile = ({ name, prefix }: BlockTemplateOptions): string => {
  const pascal = pascalCase(name);
  const rootClass = prefix ? `${prefix}__${pascal}` : pascal;

  return `import { defineBlock } from '@behivetech/blocks.core';
import { tokens } from '@behivetech/blocks.core/tokens';

/**
 * The styles of ${pascal}, written once for the web and React Native. \`block build\` writes
 * \`${name}.block.css\`, \`${name}.block.web.ts\` and \`${name}.block.native.ts\` from this file; never edit
 * those. The renderers import the generated modules, never this file.
 * Colors, spacing and type come from \`tokens\`.
 */
export const ${camelCase(name)} = defineBlock(${quoted(rootClass)}, {
  display: 'flex',
  flexDirection: 'column',
  color: tokens.color.onSurface,
});
`;
};

const webRenderer = ({ name }: BlockTemplateOptions): string => {
  const pascal = pascalCase(name);
  const block = camelCase(name);

  return `import { useBlock, type StylesFor } from '@behivetech/blocks.core';
import { type HTMLAttributes } from 'react';
import './${name}.block.css';
import { ${block} } from './${name}.block.web';

export interface ${pascal}Props extends HTMLAttributes<HTMLDivElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** An override block made with \`defineBlock\`, typed to this component's children and variants */
  styles?: StylesFor<typeof ${block}>;
  /** Content to render inside the component */
  children?: React.ReactNode;
}

/**
 * TODO: Describe the component. This JSDoc is shown with the props table.
 */
export const ${pascal} = ({
  className,
  styles,
  children,
  ...rest
}: ${pascal}Props) => {
  const [rootProps] = useBlock(${block}, {}, { className, styles });

  return (
    <div {...rest} {...rootProps}>
      {children}
    </div>
  );
};
`;
};

const webSpec = ({ name }: BlockTemplateOptions): string => {
  const pascal = pascalCase(name);

  return `import { render, screen } from '@testing-library/react';
import { ${pascal} } from './${name}.js';

describe('${pascal}', () => {
  it('renders children', () => {
    render(<${pascal}>Hello</${pascal}>);
    expect(screen.getByText('Hello')).toBeTruthy();
  });

  it('applies additional className', () => {
    render(<${pascal} className="custom">Content</${pascal}>);
    expect(screen.getByText('Content').className).toContain('custom');
  });
});
`;
};

const nativeRenderer = ({ name }: BlockTemplateOptions): string => {
  const pascal = pascalCase(name);
  const block = camelCase(name);

  return `import { useBlock, type StylesFor } from '@behivetech/blocks.core/native';
import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { ${block} } from './${name}.block.native';

export interface ${pascal}Props extends ViewProps {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with \`defineBlock\`, typed to this component's children and variants */
  styles?: StylesFor<typeof ${block}>;
  /** Content to render inside the component */
  children?: ReactNode;
}

/**
 * The React Native renderer of ${pascal}: the same block as the web one, with the same props.
 */
export const ${pascal} = ({
  style,
  styles,
  children,
  ...rest
}: ${pascal}Props) => {
  const [rootProps] = useBlock(${block}, {}, { style, styles });

  return (
    <View {...rest} {...rootProps}>
      {children}
    </View>
  );
};
`;
};

const nativeSpec = ({ name }: BlockTemplateOptions): string => {
  const pascal = pascalCase(name);

  return `import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { ${pascal} } from './${name}.native';

describe('${pascal} (native)', () => {
  it('renders children', () => {
    render(
      <${pascal}>
        <Text>Hello</Text>
      </${pascal}>,
    );
    expect(screen.getByText('Hello')).toBeTruthy();
  });

  it("styles the root with the block's styles, then the style it is given", () => {
    const style = { opacity: 0.5 };

    render(
      <${pascal} testID="root" style={style}>
        <Text>Content</Text>
      </${pascal}>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('root').props.style)).toMatchObject({
      flexDirection: 'column',
      opacity: 0.5,
    });
  });
});
`;
};

/**
 * The files of a new block component, from the one set of templates `block new` and this repository's component
 * generators share: the block, the web renderer and its spec, and (unless the package is web-only) the React
 * Native renderer and its spec. Each file's name is `<name>` and its ending from `COMPONENT_FILE_ENDINGS`.
 *
 * @throws Error on a name that is not kebab-case or would not compile as code, or a prefix that is not an identifier part.
 */
export const blockFiles = (options: BlockTemplateOptions): TemplateFile[] => {
  assertWritable(options);
  const { name, native } = options;
  const {
    block,
    web,
    webSpec: webSpecEnding,
    native: nativeEnding,
    nativeSpec: nativeSpecEnding,
  } = COMPONENT_FILE_ENDINGS;
  const files: TemplateFile[] = [
    { file: `${name}${block}`, text: blockFile(options) },
    { file: `${name}${web}`, text: webRenderer(options) },
    { file: `${name}${webSpecEnding}`, text: webSpec(options) },
  ];

  if (native) {
    files.push(
      { file: `${name}${nativeEnding}`, text: nativeRenderer(options) },
      { file: `${name}${nativeSpecEnding}`, text: nativeSpec(options) },
    );
  }

  return files;
};
