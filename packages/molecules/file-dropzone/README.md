# FileDropzone

A drag-and-drop target with a click-to-browse fallback that reports the chosen `File` objects through `onFiles` — no upload, preview or validation of its own.

## Usage

```jsx
import { FileDropzone } from "@behivetech/molecules.file-dropzone";

<FileDropzone>Content</FileDropzone>;
```

## On React Native

On a phone there is nothing to drop on, so the native `FileDropzone` is a button that opens the device's file picker through `expo-document-picker`, an optional peer dependency (`npx expo install expo-document-picker`). It keeps `accept`, `multiple` and `label`; `style` is `className` there.

- `onFiles` receives `PickedFile`s (`uri`, `name`, and `size` and `mimeType` when the platform says), not the web's `File` objects. Files are copied to the app's cache; read them from `uri`.
- `accept` takes MIME types only (`image/*,application/pdf`); the web's extensions (`.pdf`) are ignored, and with no MIME type the picker offers any file.
- Nothing is reported when the person cancels. A picker that fails to open or to read a file calls `onError`.
- Your `onPressIn`, `onPressOut`, `onHoverIn`, `onHoverOut`, `onFocus` and `onBlur` are called after the block's own, and a `hitSlop` you pass is the button's.
- The button is busy and ignores presses while the picker is open. The `label` is drawn inside a `Text`, and a text label names the button for a screen reader unless you pass an `accessibilityLabel`; the default prompt is "Tap to choose files".
