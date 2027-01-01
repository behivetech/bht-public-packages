import { Link } from "./link.js";

/** An inline link in running text: always underlined. */
export const InlineLink = () => (
  <p>
    Read the <Link href="/docs/getting-started">getting started guide</Link>{" "}
    before you add a module.
  </p>
);

/** A standalone link on its own line; underlined on hover and focus. */
export const StandaloneLink = () => (
  <Link href="/modules" variant="standalone">
    Back to modules
  </Link>
);

/** An external link opens a new tab, shows an outside-link icon and tells assistive technology. */
export const ExternalLink = () => (
  <Link
    href="https://example.com"
    variant="standalone"
    external
    externalLabel="(opens in a new tab)"
  >
    Acme
  </Link>
);

/** Pass the app's router link as `linkComponent`; here a plain function stands in for it. */
export const RouterLink = () => {
  const RouterAnchor = (props: React.ComponentProps<"a">) => (
    <a {...props} data-router="true" />
  );

  return (
    <Link href="/notes" variant="standalone" linkComponent={RouterAnchor}>
      Notes
    </Link>
  );
};

/** `inlineBlock` lays the link out as an inline-block box, so its vertical margin applies. */
export const InlineBlockLink = () => (
  <Link href="/terms" variant="standalone" inlineBlock>
    Terms of service
  </Link>
);
