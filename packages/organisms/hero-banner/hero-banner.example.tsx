import { HeroBanner } from "./hero-banner.js";

export const BasicHeroBanner = () => (
  <HeroBanner>HeroBanner content</HeroBanner>
);

export const HeroBannerWithButtons = () => (
  <HeroBanner
    headline="Build it once"
    subtext="Ship the same components to every site you run."
    ctaButtons={[
      { label: "Get started", href: "https://example.com" },
      {
        label: "Read the docs",
        href: "https://docs.example.com",
        variant: "secondary",
      },
    ]}
  />
);
