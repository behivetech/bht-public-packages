import {
  MAX_RICH_TEXT_DEPTH,
  MAX_RICH_TEXT_LENGTH,
  parseRichText,
  type RichTextNode,
} from "./rich-text-html.js";

/** The document as nested tags and text, for comparing a tree at a glance. */
const outline = (nodes: RichTextNode[]): unknown[] =>
  nodes.map((node) =>
    node.type === "text" ? node.text : [node.tag, ...outline(node.children)],
  );

describe("parseRichText", () => {
  it("reads paragraphs, marks and line breaks", () => {
    expect(
      outline(
        parseRichText("<p>One <strong>two</strong><br><em>three</em></p>"),
      ),
    ).toEqual([["p", "One ", ["strong", "two"], ["br"], ["em", "three"]]]);
  });

  it("reads lists, with their nested lists", () => {
    expect(
      outline(parseRichText("<ul><li><p>a</p><ol><li>b</li></ol></li></ul>")),
    ).toEqual([["ul", ["li", ["p", "a"], ["ol", ["li", "b"]]]]]);
  });

  it("reads attributes in every quoting, and a boolean one", () => {
    const [anchor] = parseRichText(
      "<a href=\"https://example.com/?a=1&amp;b=2\" title='t' rel=nofollow download>x</a>",
    );

    expect(anchor).toMatchObject({
      tag: "a",
      attrs: {
        href: "https://example.com/?a=1&b=2",
        title: "t",
        rel: "nofollow",
        download: "",
      },
    });
  });

  it("reads a void element and a self-closed one as having no children", () => {
    expect(
      outline(parseRichText('<p>a<img src="/x.png" alt="x">b<br/>c</p>')),
    ).toEqual([["p", "a", ["img"], "b", ["br"], "c"]]);
  });

  it("decodes named and numeric character references", () => {
    expect(
      outline(
        parseRichText(
          "<p>&lt;b&gt; &amp; &quot;q&quot; &#39;s&#x27; &#x1F600;&nbsp;&unknown;</p>",
        ),
      ),
    ).toEqual([["p", "<b> & \"q\" 's' \u{1F600} &unknown;"]]);
  });

  it("drops comments, and script and style with their contents", () => {
    expect(
      outline(
        parseRichText(
          "<p>a<!-- hidden --></p><script>alert(1)</script><style>p{}</style><p>b</p>",
        ),
      ),
    ).toEqual([
      ["p", "a"],
      ["p", "b"],
    ]);
  });

  it("keeps the children of an element it does not know", () => {
    expect(outline(parseRichText("<section><p>a</p></section>"))).toEqual([
      ["section", ["p", "a"]],
    ]);
  });

  it("ignores an end tag that closes nothing, and closes what was left open", () => {
    expect(outline(parseRichText("</p><p>a<strong>b"))).toEqual([
      ["p", "a", ["strong", "b"]],
    ]);
  });

  it("closes an inner element with its own end tag, even past an unclosed one", () => {
    expect(outline(parseRichText("<p><em><strong>a</em>b</p>"))).toEqual([
      ["p", ["em", ["strong", "a"]], "b"],
    ]);
  });

  it("treats text that is not markup as text", () => {
    expect(outline(parseRichText("1 < 2 and 3 > 2"))).toEqual([
      "1 < 2 and 3 > 2",
    ]);
  });

  it("is case-insensitive about tags", () => {
    expect(outline(parseRichText("<P>a</P>"))).toEqual([["p", "a"]]);
  });

  it.each([
    "&#99999999;",
    "&#x110000;",
    "&#xD800;",
    "&#xDFFF;",
    "&#0;",
    "&#99999999999999999999;",
  ])(
    "reads %s, which is not a Unicode scalar value, as the replacement character",
    (reference) => {
      expect(outline(parseRichText(`<p>${reference}</p>`))).toEqual([
        ["p", "\ufffd"],
      ]);
    },
  );

  it("keeps the first and the last scalar values", () => {
    expect(outline(parseRichText("<p>&#1;&#x10FFFF;</p>"))).toEqual([
      ["p", "\u0001\u{10FFFF}"],
    ]);
  });
});

describe("parseRichText: hostile input", () => {
  const FAST_MS = 1000;
  const SIZE = 40_000;
  const finishesFast = (html: string) => {
    const started = performance.now();

    parseRichText(html);
    expect(performance.now() - started).toBeLessThan(FAST_MS);
  };

  it.each([
    ["unterminated comments", "<!--".repeat(SIZE)],
    ["tags with attributes and no end", "<a" + " b".repeat(SIZE)],
    ["tags with values and no end", "<a" + " b=c".repeat(SIZE)],
    ["open brackets", "<a".repeat(SIZE)],
    ["open quotes", '<a b="'.repeat(SIZE)],
    ["end tags that close nothing", "<b>".repeat(SIZE) + "</i>".repeat(SIZE)],
    [
      "end tags that close everything",
      "<b>".repeat(SIZE) + "</b>".repeat(SIZE),
    ],
    ["alternating end tags", "<b><i>".repeat(SIZE / 2) + "</b>".repeat(SIZE)],
    ["deep nesting", "<div>".repeat(SIZE) + "x" + "</div>".repeat(SIZE)],
    ["a huge document", "<p>a</p>".repeat(MAX_RICH_TEXT_LENGTH)],
  ])("finishes %s fast", (_name, html) => {
    finishesFast(html);
  });

  it("drops an unterminated comment to the end of the input", () => {
    expect(outline(parseRichText("<p>a</p><!-- b <p>c</p>"))).toEqual([
      ["p", "a"],
    ]);
  });

  it("reads a long tag that never closes as text", () => {
    const html = `<a ${"b ".repeat(2000)}>x`;

    expect(parseRichText(html)).toEqual([{ type: "text", text: html }]);
  });

  it("keeps nesting within the depth cap, with the rest of the content in the last element kept", () => {
    const depth = MAX_RICH_TEXT_DEPTH + 20;
    const [root] = parseRichText(
      "<div>".repeat(depth) + "deep" + "</div>".repeat(depth) + "<p>after</p>",
    );
    let levels = 0;
    let node: RichTextNode | undefined = root;

    while (node?.type === "element" && node.children[0]) {
      levels += 1;
      node = node.children[0];
    }

    expect(levels).toBe(MAX_RICH_TEXT_DEPTH);
    expect(node).toEqual({ type: "text", text: "deep" });
  });

  it("closes the right element after a capped one", () => {
    const depth = MAX_RICH_TEXT_DEPTH + 2;
    const nodes = parseRichText(
      "<div>".repeat(depth) + "a" + "</div>".repeat(depth) + "<p>b</p>",
    );

    expect(nodes).toHaveLength(2);
    expect(nodes[1]).toMatchObject({ tag: "p" });
  });

  it("drops what follows the length cap", () => {
    const nodes = parseRichText("a".repeat(MAX_RICH_TEXT_LENGTH) + "<p>x</p>");

    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toMatchObject({ type: "text" });
  });

  it("does not read markup inside script as markup", () => {
    expect(outline(parseRichText("<script><p>a</p></script><p>b</p>"))).toEqual(
      [["p", "b"]],
    );
  });
});
