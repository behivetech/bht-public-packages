// React Native has no `RichTextEditor` yet: TipTap, the editor the web one is built on, has no native build, and
// a read-only view under the editor's name would promise editing it cannot do (#654 tracks a real editor). This
// file is what `./rich-text-editor` means on React Native, so the web editor never reaches a native bundle and the
// package's native entry exports the read-only `RichText` alone.
export {};
