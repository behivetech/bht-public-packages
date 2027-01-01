import { useState } from "react";
import { FileDropzone } from "./file-dropzone.js";

export const BasicFileDropzone = () => {
  const [names, setNames] = useState<string[]>([]);

  return (
    <>
      <FileDropzone
        onFiles={(files) => setNames(files.map((file) => file.name))}
      />
      {names.length > 0 && <p>Chosen: {names.join(", ")}</p>}
    </>
  );
};

export const ImagesOnlyFileDropzone = () => (
  <FileDropzone
    onFiles={(files) => console.log(files)}
    accept="image/*"
    label="Drop images here"
  />
);
