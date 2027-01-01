import {
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";

import "./print-document.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { printDocument } from "./print-document.block.web";

/** The custom property the `@page` margin box reads; it must sit on the root element because a page margin box inherits from there, not from this component. */
const RUNNING_TITLE_PROPERTY = "--print-document-running-title";

/** One entry per mounted document, oldest mount first and kept in place for the document's whole mount; `title` is empty while it has no running title. The last entry with a title is the one `<html>` shows. Module-level because every instance writes to the same root element, so it is per module instance: an app that loads both the ESM and the CJS build gets two lists. */
const mountedTitles: { title: string }[] = [];

/** One section of the document: its own page, listed in the contents. */
export interface PrintDocumentSection {
  /** Unique within the page, so prefix it if it comes from user data (a slug such as `main` would collide with another element); the section's `id` and the target of its contents link */
  id: string;
  /** The section heading (an `h2`) and its entry in the contents */
  title: string;
  /** The section body, already rendered (for stored HTML, render it through `RichText`) */
  content: ReactNode;
}

export interface PrintDocumentProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "title"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** The cover page content. It prints on its own page with no running title. Omit it for a document without a cover */
  cover?: ReactNode;
  /** The heading of the contents page, which lists every section in order with no page numbers. Omit it for no contents page */
  toc?: string;
  /** The sections in print order; each starts on a new page */
  sections: PrintDocumentSection[];
  /**
   * Text repeated in the top margin of every page after the cover. It prints only where the browser supports page margin boxes.
   * A page margin box inherits from the root element, so this sets the custom property `--print-document-running-title` as an inline style on `<html>` once mounted. That is a documented exception to the no-inline-styles rule: it is the only way to pass a prop to a margin box. No title prints before hydration or with JavaScript off. With several documents mounted, `<html>` holds the title of the one mounted last that is still mounted and has a title (retitling a document does not change its place), whatever order they unmount in, and nothing once none is left
   */
  runningTitle?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof printDocument>;
}

/**
 * Turns text into a CSS string token; quotes and backslashes are escaped and a
 * line break is flattened so one title cannot end the declaration.
 */
const toCssString = (text: string): string =>
  JSON.stringify(text.replace(/\s+/g, " "));

/** Writes the last remaining title to `<html>`, or clears it when none is left. */
const applyRunningTitle = () => {
  const rootElement = document.documentElement;
  const last = [...mountedTitles].reverse().find(({ title }) => title);

  if (last) {
    rootElement.style.setProperty(
      RUNNING_TITLE_PROPERTY,
      toCssString(last.title),
    );
  } else {
    rootElement.style.removeProperty(RUNNING_TITLE_PROPERTY);
  }
};

/**
 * A printable book as a template: an optional cover page, an optional contents
 * page that links to each section, then one section per entry, each starting on
 * a new US Letter page. The print rules use their own named page, so they
 * never change how any other page of the site prints. On screen each page shows
 * as a white sheet with dark text, the same as on paper, whatever the site theme.
 *
 * The running title is handed to the page margin box through a custom property
 * on the root element, so it appears once the component has mounted.
 */
export const PrintDocument = ({
  className,
  cover,
  toc,
  sections,
  runningTitle,
  styles,
  ...rest
}: PrintDocumentProps) => {
  const [rootProps, childProps] = useBlock(
    printDocument,
    {},
    { className, styles },
  );
  const headingIdBase = useId();
  const tocHeadingId = `${headingIdBase}-toc`;

  const entryRef = useRef({ title: "" });

  // The entry joins the list once per mount and stays in its place, so
  // retitling a document never moves it ahead of one mounted after it.
  useEffect(() => {
    const entry = entryRef.current;

    mountedTitles.push(entry);

    // Remove only this document's entry, so whichever document unmounts first
    // never brings back a title that no mounted document owns.
    return () => {
      const index = mountedTitles.indexOf(entry);

      if (index >= 0) {
        mountedTitles.splice(index, 1);
        applyRunningTitle();
      }
    };
  }, []);

  useEffect(() => {
    entryRef.current.title = runningTitle?.trim() ?? "";
    applyRunningTitle();
  }, [runningTitle]);

  return (
    <div {...rest} {...rootProps}>
      {cover && <section {...childProps("cover")}>{cover}</section>}
      {toc && sections.length > 0 && (
        <nav {...childProps("toc")} aria-labelledby={tocHeadingId}>
          <h2 id={tocHeadingId} {...childProps("tocHeading")}>
            {toc}
          </h2>
          <ol {...childProps("tocList")}>
            {sections.map(({ id, title }) => (
              <li key={id} {...childProps("tocItem")}>
                <a href={`#${id}`} {...childProps("tocLink")}>
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {sections.map(({ id, title, content }, index) => (
        <section
          key={id}
          id={id}
          {...childProps("section")}
          aria-labelledby={`${headingIdBase}-${index}`}
        >
          <h2 id={`${headingIdBase}-${index}`} {...childProps("sectionTitle")}>
            {title}
          </h2>
          {content}
        </section>
      ))}
    </div>
  );
};
