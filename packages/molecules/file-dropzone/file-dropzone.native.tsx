import {
  pressHandlers,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { getDocumentAsync } from "expo-document-picker";
import { useRef, useState, type ReactNode } from "react";
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { fileDropzone } from "./file-dropzone.block.native";

/** A file the picker returned. Read it from `uri` (with `expo-file-system`, or upload it from there). */
export interface PickedFile {
  /** Where the file is, as a `file://` address in the app's cache */
  uri: string;
  /** The file's name, with its extension */
  name: string;
  /** Size in bytes, when the platform says */
  size?: number;
  /** MIME type, when the platform says */
  mimeType?: string;
}

export interface FileDropzoneProps extends Omit<
  PressableProps,
  "style" | "children" | "onPress" | "disabled"
> {
  /** Called with the chosen files; not called when the person cancels the picker */
  onFiles: (files: PickedFile[]) => void;
  /** Called when the picker fails to open or to read a file */
  onError?: (error: unknown) => void;
  /** MIME types the picker offers, separated by commas, e.g. "image/*,application/pdf"; the web's file extensions (`.pdf`) are ignored. Omit for any file. A system picker can still offer a file of another type (iOS counts an Illustrator file as an image): a chosen file whose type is not accepted is left out of `onFiles` and reported to `onError`. */
  accept?: string;
  /** Whether more than one file can be selected at once; defaults to true */
  multiple?: boolean;
  /** Prompt content; defaults to "Tap to choose files". The label is drawn inside a `Text`; a text label names the button for a screen reader unless you pass an `accessibilityLabel`. */
  label?: ReactNode;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof fileDropzone>;
}

const DEFAULT_LABEL = "Tap to choose files";
const ANY_FILE = "*/*";

/** The MIME types of an `accept` string: the entries that name a type (not a `.ext`), or any file when none do. */
const getMimeTypes = (accept: string | undefined): string[] => {
  const types = (accept ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.includes("/"));

  return types.length > 0 ? types : [ANY_FILE];
};

/** Whether a file's MIME type is one the `accept` types name (`image/*` covers every image). A file with no type passes: the platform did not say. */
const isAccepted = (mimeType: string | undefined, types: string[]): boolean =>
  mimeType === undefined ||
  types.some(
    (type) =>
      type === ANY_FILE ||
      type === mimeType ||
      (type.endsWith("/*") && mimeType.startsWith(type.slice(0, -1))),
  );

/**
 * The React Native renderer of FileDropzone: the same block as the web one, as a button that opens the
 * device's file picker (`expo-document-picker`, an optional peer dependency: an Expo app lists it, `npx expo
 * install expo-document-picker`). There is no drag and drop on a phone. `onFiles` receives `PickedFile`s (a
 * `uri`, not the web's `File` objects), and `accept` takes MIME types only. The picker opens once at a time.
 * Your press, hover and focus handlers are called after the block's own, and a `hitSlop` you pass is the button's.
 */
export const FileDropzone = ({
  onFiles,
  onError,
  accept,
  multiple = true,
  label = DEFAULT_LABEL,
  style,
  styles,
  ...rest
}: FileDropzoneProps) => {
  const [isPicking, setIsPicking] = useState(false);
  const [rootProps, childProps] = useBlock(
    fileDropzone,
    {},
    {
      style,
      styles,
      // The block's own handlers track its states; the consumer's are called after them, not replaced by the spread.
      handlers: pressHandlers(rest),
      hitSlop: rest.hitSlop,
    },
  );
  const isWords = typeof label === "string" || typeof label === "number";

  // a ref, not the state alone: two presses in one frame both see the state as not busy
  const picking = useRef(false);

  const pick = async () => {
    if (picking.current) {
      return;
    }
    picking.current = true;
    setIsPicking(true);
    let files: PickedFile[] = [];
    let refused: string[] = [];
    const types = getMimeTypes(accept);

    try {
      const result = await getDocumentAsync({
        type: types,
        multiple,
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        const picked = result.assets.map(({ uri, name, size, mimeType }) => ({
          uri,
          name,
          size,
          mimeType,
        }));

        files = picked.filter((file) => isAccepted(file.mimeType, types));
        refused = picked
          .filter((file) => !isAccepted(file.mimeType, types))
          .map((file) => file.name);
      }
    } catch (error) {
      onError?.(error);
    } finally {
      picking.current = false;
      setIsPicking(false);
    }
    // outside the try: an error thrown by the caller's handler is the caller's, not a picker failure
    if (refused.length > 0) {
      onError?.(new Error(`Not an accepted file type: ${refused.join(", ")}`));
    }
    if (files.length > 0) {
      onFiles(files);
    }
  };

  return (
    <Pressable
      accessibilityLabel={isWords ? String(label) : undefined}
      {...rest}
      {...rootProps}
      role="button"
      accessibilityState={{ busy: isPicking }}
      disabled={isPicking}
      onPress={() => void pick()}
    >
      <Text {...childProps("label")}>{label}</Text>
    </Pressable>
  );
};
