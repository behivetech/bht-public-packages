import { useImageStatus } from "./use-image-status.js";

const LOADED_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='100'><rect width='160' height='100' fill='%23c9b6e4'/></svg>";
const BROKEN_IMAGE = "/image-that-does-not-exist.jpg";

const StatusImage = ({ src, alt }: { src: string; alt: string }) => {
  const { ref, status, handlers } = useImageStatus(src);

  return (
    <div ref={ref} {...handlers}>
      <img src={src} alt={alt} width={160} height={100} />
      <p>Status: {status}</p>
    </div>
  );
};

/** An image that loads reports `loaded`; one that breaks reports `error`. */
export const BasicUseImageStatus = () => (
  <>
    <StatusImage src={LOADED_IMAGE} alt="A lilac swatch" />
    <StatusImage src={BROKEN_IMAGE} alt="A missing picture" />
  </>
);
