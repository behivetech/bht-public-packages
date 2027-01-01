import { createElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { useImageStatus } from "./use-image-status.js";

const Probe = ({ src, alt = "" }: { src: string; alt?: string }) => {
  const { ref, status, alt: failedAlt, handlers } = useImageStatus(src);

  return createElement(
    "div",
    { ref, ...handlers },
    createElement("img", { src, alt }),
    createElement("output", { "data-testid": "status" }, status),
    createElement("output", { "data-testid": "alt" }, failedAlt),
  );
};

// jsdom never loads images, so `complete` and `naturalWidth` are stubbed: an
// image has settled only when its src says so.
beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, "complete", {
    configurable: true,
    get(this: HTMLImageElement) {
      return /\/(broken|done)\.jpg$/.test(this.src);
    },
  });
  Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
    configurable: true,
    get(this: HTMLImageElement) {
      return this.src.endsWith("/done.jpg") ? 10 : 0;
    },
  });
});

const getStatus = () => screen.getByTestId("status").textContent;

describe("useImageStatus", () => {
  it("starts at loading", () => {
    render(createElement(Probe, { src: "/pending.jpg" }));
    expect(getStatus()).toBe("loading");
  });

  it("reports loaded when the image fires load", () => {
    render(createElement(Probe, { src: "/pending.jpg" }));
    fireEvent.load(screen.getByRole("presentation"));
    expect(getStatus()).toBe("loaded");
  });

  it("reports error and keeps the alt text when the image fires error", () => {
    render(createElement(Probe, { src: "/pending.jpg", alt: "A porch" }));
    fireEvent.error(screen.getByAltText("A porch"));
    expect(getStatus()).toBe("error");
    expect(screen.getByTestId("alt").textContent).toBe("A porch");
  });

  it("ignores load and error from an element that is not an image", () => {
    render(createElement(Probe, { src: "/pending.jpg" }));
    const wrapper = screen.getByTestId("status").parentElement as HTMLElement;
    const video = document.createElement("video");
    wrapper.appendChild(video);
    fireEvent.error(video);
    fireEvent.load(video);
    expect(getStatus()).toBe("loading");
  });

  it("reads an image that broke before React attached", () => {
    render(createElement(Probe, { src: "/broken.jpg", alt: "A porch" }));
    expect(getStatus()).toBe("error");
  });

  it("reads an image that finished before React attached", () => {
    render(createElement(Probe, { src: "/done.jpg" }));
    expect(getStatus()).toBe("loaded");
  });

  it("starts again at loading when the key changes", () => {
    const { rerender } = render(createElement(Probe, { src: "/pending.jpg" }));
    fireEvent.error(screen.getByRole("presentation"));
    rerender(createElement(Probe, { src: "/next.jpg" }));
    expect(getStatus()).toBe("loading");
  });
});
