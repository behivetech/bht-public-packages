import { useRef, useState, type DragEvent, type ReactNode } from "react";

import "./file-dropzone.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { fileDropzone } from "./file-dropzone.block.web";

export interface FileDropzoneProps {
  /** Called with the chosen files, from either a drop or the click-to-browse fallback */
  onFiles: (files: File[]) => void;
  /** Native `accept` attribute passed to the underlying file input, e.g. "image/*,application/pdf" */
  accept?: string;
  /** Whether more than one file can be selected at once; defaults to true */
  multiple?: boolean;
  /** Prompt content; defaults to a generic drag-and-drop message */
  label?: ReactNode;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof fileDropzone>;
}

/**
 * A drag-and-drop target with a click-to-browse fallback. Reports the chosen `File`
 * objects via `onFiles` — no upload, preview, or validation logic; that's the
 * consumer's concern.
 */
export const FileDropzone = ({
  onFiles,
  accept,
  multiple = true,
  label = "Drag and drop files here, or click to browse",
  className,
  styles,
}: FileDropzoneProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [rootProps] = useBlock(
    fileDropzone,
    { dragging: isDragging },
    { className, styles },
  );

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <div
      {...rootProps}
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {label}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(event) => {
          if (event.target.files) onFiles(Array.from(event.target.files));
          event.target.value = "";
        }}
      />
    </div>
  );
};
