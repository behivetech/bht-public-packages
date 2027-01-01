# Use Image Status

Tracks whether the image inside a wrapper is loading, loaded or failed, whatever component drew it, so a card or a gallery can swap a broken image for a fallback.

## Usage

```jsx
import { useImageStatus } from "@behivetech/hooks.use-image-status";

const Example = () => {
  const { ref, status, handlers } = useImageStatus("/blue-hour.jpg");
  return (
    <div ref={ref} {...handlers}>
      {status === "error" ? (
        <span>Image unavailable</span>
      ) : (
        <img src="/blue-hour.jpg" alt="Blue hour on the porch" />
      )}
    </div>
  );
};

<Example />;
```

The ```jsx block above runs live on the docs site. The signature, parameters and return value shown there come from the hook's TypeScript and JSDoc; keep the `@param`, `@returns` and `@example` tags current.

## Behavior

- Attach `ref` and spread `handlers` on the element that wraps the image. `load` and `error` do not bubble, so the handlers use React's capture phase and work with any component that renders an `<img>` inside, such as `next/image`.
- `resetKey` names the image. A new key starts again at `loading`; an image that changed without a new key keeps its earlier status, so key it by the image's `src`.
- An image that finished or broke before hydration fires no event, so a new key also reads `complete` and `naturalWidth` from the DOM.
