// `RichTextEditor` and its types, on the web only: on React Native `./rich-text-editor` is
// `rich-text-editor.native.ts`, which exports nothing until editing exists there (#654).
export * from "./rich-text-editor";
export { RichText } from "./rich-text";
export type { RichTextProps } from "./rich-text";
