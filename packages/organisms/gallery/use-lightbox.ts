import { useRef, useState } from "react";

interface UseLightboxOptions {
  /** Called with `true` and the opened index, and with `false` and the index showing when it closes */
  onOpenChange?: (open: boolean, index: number) => void;
}

/**
 * Open state for the gallery lightbox, and where focus goes when it closes: the
 * thumbnail of the image showing at that moment, not the one first opened,
 * scrolled into view.
 */
export const useLightbox = ({ onOpenChange }: UseLightboxOptions) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);
  // The image showing, kept outside state so the close handlers read the latest.
  const shownIndex = useRef(0);

  const open = (index: number) => {
    shownIndex.current = index;
    setOpenIndex(index);
    onOpenChange?.(true, index);
  };

  const changeIndex = (index: number) => {
    shownIndex.current = index;
    setOpenIndex(index);
  };

  const close = () => {
    setOpenIndex(null);
    onOpenChange?.(false, shownIndex.current);
  };

  const restoreFocus = (event: Event) => {
    const thumbnail = thumbnails.current[shownIndex.current];

    event.preventDefault();
    thumbnail?.focus();
    thumbnail?.scrollIntoView?.({ block: "nearest" });
  };

  const registerThumbnail =
    (index: number) => (element: HTMLButtonElement | null) => {
      thumbnails.current[index] = element;
    };

  return {
    openIndex,
    open,
    changeIndex,
    close,
    restoreFocus,
    registerThumbnail,
  };
};

/** What `useLightbox` returns, for the components that read or drive it. */
export type LightboxState = ReturnType<typeof useLightbox>;
