import {
  useRef,
  type DragEvent,
  type PointerEvent,
  type RefObject,
} from "react";

/** Horizontal travel that commits a swipe on its own */
export const SWIPE_DISTANCE_PX = 50;
/** A faster flick commits even when it is short */
export const SWIPE_VELOCITY_PX_PER_MS = 0.3;
/** Past the first or last image the drag follows the finger at this fraction */
export const RUBBER_BAND = 0.3;
/** The custom property the stylesheet reads to offset the image */
export const DRAG_PROPERTY = "--gallery-drag";
/** Set to `none` while a finger is down so the image is not eased behind it */
export const DRAG_TRANSITION_PROPERTY = "--gallery-drag-transition";

interface UseSwipeOptions {
  /** Whether there is an image to go to on each side */
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

interface Gesture {
  startX: number;
  startY: number;
  startTime: number;
  pointerId: number;
}

type SwipeEvent = PointerEvent<HTMLElement>;

/**
 * Touch swipe with pointer events and no dependency. The image follows the
 * finger by writing one custom property on the tracked element (re-rendering on
 * every move would be wasteful); the stylesheet turns it into a transform. A
 * swipe left goes next, right goes previous; at either end the drag rubber-bands
 * and snaps back. A mouse release the stage never heard of ends the gesture on
 * the next move, and a native drag never starts on the stage.
 */
export const useSwipe = ({
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
}: UseSwipeOptions) => {
  const trackRef: RefObject<HTMLDivElement | null> = useRef(null);
  const gesture = useRef<Gesture | null>(null);

  const setDrag = (offsetPx: number) => {
    const style = trackRef.current?.style;

    style?.setProperty(DRAG_PROPERTY, `${offsetPx}px`);
    if (offsetPx === 0) {
      style?.removeProperty(DRAG_TRANSITION_PROPERTY);
    } else {
      style?.setProperty(DRAG_TRANSITION_PROPERTY, "none");
    }
  };

  // Stop the hit-testing side effects of a finished or cancelled gesture.
  const finish = (event: SwipeEvent) => {
    if (gesture.current) {
      event.currentTarget.releasePointerCapture?.(gesture.current.pointerId);
    }
    gesture.current = null;
    setDrag(0);
  };

  // Only the first finger, or the main mouse button, starts a gesture; a second
  // finger or another pointer id never restarts or ends it.
  const isTracked = (event: SwipeEvent) =>
    gesture.current?.pointerId === event.pointerId;

  const onPointerDown = (event: SwipeEvent) => {
    if (event.isPrimary && event.button === 0) {
      gesture.current = {
        startX: event.clientX,
        startY: event.clientY,
        startTime: performance.now(),
        pointerId: event.pointerId,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  const onPointerUp = (event: SwipeEvent) => {
    const start = gesture.current;

    if (start && isTracked(event)) {
      const dx = event.clientX - start.startX;
      const dy = event.clientY - start.startY;
      const elapsed = Math.max(performance.now() - start.startTime, 1);
      const isHorizontal = Math.abs(dx) > Math.abs(dy);
      const commits =
        isHorizontal &&
        (Math.abs(dx) > SWIPE_DISTANCE_PX ||
          Math.abs(dx) / elapsed > SWIPE_VELOCITY_PX_PER_MS);

      finish(event);

      if (commits && dx < 0 && canGoNext) {
        onNext();
      } else if (commits && dx > 0 && canGoPrevious) {
        onPrevious();
      }
    }
  };

  // A mouse moving with no button held means its release never reached the stage (let go outside the frame or
  // the window, where some browsers send no `pointerup`). The mouse keeps one pointer id, so without this the
  // image would go on following the pointer after the button is up; the move is taken as the release instead.
  const releaseWasMissed = (event: SwipeEvent) =>
    event.pointerType === "mouse" && event.buttons === 0;

  const onPointerMove = (event: SwipeEvent) => {
    const start = gesture.current;

    if (start && isTracked(event) && releaseWasMissed(event)) {
      onPointerUp(event);
    } else if (start && isTracked(event)) {
      const dx = event.clientX - start.startX;
      const dy = event.clientY - start.startY;
      const blocked = dx < 0 ? !canGoNext : !canGoPrevious;

      if (Math.abs(dx) > Math.abs(dy)) {
        setDrag(blocked ? dx * RUBBER_BAND : dx);
      }
    }
  };

  return {
    trackRef,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: (event: SwipeEvent) => {
        if (isTracked(event)) {
          finish(event);
        }
      },
      // The browser took the capture away mid-gesture (the element moved, another capture began): end it, so
      // nothing is left following the pointer. After a release the gesture is already over and this does nothing.
      onLostPointerCapture: (event: SwipeEvent) => {
        if (isTracked(event)) {
          finish(event);
        }
      },
      // A native drag (of the picture, or of selected text) would take the pointer over and end its events with
      // the drag image stuck to the cursor; the swipe is the stage's only drag.
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.preventDefault();
      },
    },
  };
};
