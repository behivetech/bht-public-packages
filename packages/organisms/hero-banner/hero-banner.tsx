import { type ReactNode } from "react";
import "./hero-banner.block.css";
import { cssUrl, useBlock, type StylesFor } from "@behivetech/blocks.core";
import { heroBanner } from "./hero-banner.block.web";

const ALIGN_KEYS = {
  left: "alignLeft",
  center: "alignCenter",
  right: "alignRight",
} as const;

/** One call-to-action link in `ctaButtons`. */
export interface HeroBannerCta {
  /** Link text; a button with no label is skipped */
  label?: string;
  /** Destination URL; a button with no href is skipped */
  href?: string;
  /** Visual weight — the first button usually leads, the rest support */
  variant?: "primary" | "secondary";
}

export interface HeroBannerProps {
  /** Main heading text */
  headline?: string;
  /** Supporting text shown below the headline */
  subtext?: string;
  /** Background image URL rendered behind the content */
  imageUrl?: string;
  /**
   * Background image URL used instead of `imageUrl` on phones (up to 40rem wide), for artwork
   * composed for a tall, narrow frame; without it phones show `imageUrl`
   */
  imageUrlPhone?: string;
  /** Call-to-action links; an entry without both a label and an href is skipped */
  ctaButtons?: HeroBannerCta[];
  /** Horizontal alignment of the content; defaults to center */
  align?: "left" | "center" | "right";
  /**
   * Where the content sits vertically on phones: `center` (default) or `bottom`, which leaves
   * the artwork above the text clear. Wider screens always center it.
   */
  phoneContentAlign?: "center" | "bottom";
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Additional content rendered after the CTA */
  children?: ReactNode;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof heroBanner>;
}

/**
 * A full-width hero: a background image under a scrim, with a headline,
 * subtext and call-to-action links on top.
 *
 * **Styling hook:** the scrim's darkness is read from the
 * `--hero-banner-scrim-opacity` custom property (default `0.4`). A site whose
 * editors pick any photo sets it on its own class, e.g. `0.6` to keep the white
 * text above 4.5:1 over a pale photo.
 */
export const HeroBanner = ({
  headline,
  subtext,
  imageUrl,
  imageUrlPhone,
  ctaButtons,
  align = "center",
  phoneContentAlign = "center",
  className,
  children,
  styles,
}: HeroBannerProps) => {
  const [rootProps, childProps] = useBlock(
    heroBanner,
    {
      [ALIGN_KEYS[align]]: true,
      phoneBottom: phoneContentAlign === "bottom",
    },
    {
      className,
      styles,
      // The images travel as custom properties, so the block decides which one a phone shows.
      vars: {
        image: imageUrl ? cssUrl(imageUrl) : undefined,
        imagePhone: imageUrlPhone ? cssUrl(imageUrlPhone) : undefined,
      },
    },
  );

  // `ctaButtons` can come from content an editor saved half-filled (a label
  // typed before the URL was pasted). Those entries are skipped rather than
  // rendered as a dead link.
  const ctas: HeroBannerCta[] = (
    Array.isArray(ctaButtons) ? ctaButtons : []
  ).filter(
    (cta): cta is HeroBannerCta =>
      Boolean(cta) && Boolean(cta.label) && Boolean(cta.href),
  );

  const ctaProps = (variant: HeroBannerCta["variant"]) =>
    variant === "secondary"
      ? childProps("cta", { className: childProps("ctaSecondary").className })
      : childProps("cta");

  return (
    <div {...rootProps}>
      <div {...childProps("content")}>
        {headline && <h1 {...childProps("headline")}>{headline}</h1>}
        {subtext && <p {...childProps("subtext")}>{subtext}</p>}
        {ctas.length > 0 && (
          <div {...childProps("ctas")}>
            {ctas.map((cta, index) => (
              <a
                key={`${cta.href}-${index}`}
                {...ctaProps(cta.variant)}
                href={cta.href}
              >
                {cta.label}
              </a>
            ))}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
