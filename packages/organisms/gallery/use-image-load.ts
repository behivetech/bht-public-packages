import { useState } from "react";

/** Where an image drawn by React Native's `Image` is: still loading, drawn, or failed. */
export type ImageLoadStatus = "loading" | "loaded" | "error";

/**
 * The load state of one `Image`, from its `onLoad` and `onError`. It starts as "loading" and never goes back,
 * so key the component that holds it by the image's source: a new source mounts a fresh state. Native only:
 * the web reads the same facts from the DOM through `useImageStatus`.
 */
export const useImageLoad = () => {
  const [status, setStatus] = useState<ImageLoadStatus>("loading");

  return {
    status,
    onLoad: () => setStatus("loaded"),
    onError: () => setStatus("error"),
  };
};
