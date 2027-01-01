import {
  useEffect,
  useRef,
  useState,
  type ReactEventHandler,
  type RefObject,
} from "react";

/** Where an image is: still loading, shown, or failed. */
export type ImageStatus = "loading" | "loaded" | "error";

interface ImageStatusResult<T extends HTMLElement> {
  /** Attach to the element that contains the rendered `<img>` */
  ref: RefObject<T | null>;
  /** `loading` until the image settles, then `loaded` or `error` */
  status: ImageStatus;
  /** Alt text of the image that failed, or an empty string, so a fallback can still describe it */
  alt: string;
  /** Spread on the same element: load and error do not bubble, so React's capture phase catches them */
  handlers: {
    onLoadCapture: ReactEventHandler;
    onErrorCapture: ReactEventHandler;
  };
}

interface ImageResult {
  /** The image the result belongs to; a new key starts again at `loading` */
  key: string;
  status: ImageStatus;
  /** The failed image's alt text, or an empty string */
  alt: string;
}

/**
 * Tracks whether the `<img>` inside a wrapper has loaded or failed, whatever
 * component drew it (a plain `<img>` or an app's `next/image`). `resetKey`
 * names the image: a new key starts again at `loading`. An image that settled
 * before hydration fires no event, so a new key also reads `complete`.
 *
 * @typeParam T The wrapper element type; defaults to `HTMLDivElement`.
 * @param resetKey Names the image; change it when the image changes.
 * @returns A ref and the capture handlers for the wrapper, the status, and the alt text of a failed image.
 * @example
 * ```tsx
 * const { ref, status, handlers } = useImageStatus(src);
 * <div ref={ref} {...handlers}>
 *   {status === "error" ? <Fallback /> : <img src={src} alt="" />}
 * </div>
 * ```
 */
export const useImageStatus = <T extends HTMLElement = HTMLDivElement>(
  resetKey: string,
): ImageStatusResult<T> => {
  const ref = useRef<T | null>(null);
  const [result, setResult] = useState<ImageResult>({
    key: resetKey,
    status: "loading",
    alt: "",
  });
  const isCurrent = result.key === resetKey;
  const status = isCurrent ? result.status : "loading";

  useEffect(() => {
    const img = ref.current?.querySelector("img");

    // An image that settled before React attached fires no event later, so a
    // finished image with no pixels (a 404 under SSR) is an error now.
    if (img?.complete) {
      setResult({
        key: resetKey,
        status: img.naturalWidth > 0 ? "loaded" : "error",
        alt: img.alt,
      });
    }
  }, [resetKey]);

  return {
    ref,
    status,
    alt: status === "error" ? result.alt : "",
    handlers: {
      onLoadCapture: (event) => {
        if (event.target instanceof HTMLImageElement) {
          setResult({ key: resetKey, status: "loaded", alt: "" });
        }
      },
      onErrorCapture: (event) => {
        if (event.target instanceof HTMLImageElement) {
          setResult({ key: resetKey, status: "error", alt: event.target.alt });
        }
      },
    },
  };
};
