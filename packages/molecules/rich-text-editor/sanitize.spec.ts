import sanitizeHtml from "sanitize-html";
import { getRichTextSanitizeOptions, sanitizeRichText } from "./sanitize.js";

const CHECKLIST =
  '<ul data-type="taskList">' +
  '<li data-checked="false" data-type="taskItem"><label><input type="checkbox" disabled="disabled" aria-label="Buy milk" /><span></span></label><div><p>Buy milk</p></div></li>' +
  '<li data-checked="true" data-type="taskItem"><label><input type="checkbox" disabled="disabled" aria-label="Pack tent" checked="checked" /><span></span></label><div><p>Pack tent</p></div></li>' +
  "</ul>";

describe("sanitizeRichText without the checklist", () => {
  it("keeps what the editor produces", () => {
    const html =
      '<h2>Title</h2><p>A <strong>bold</strong> <em>word</em> and <a href="https://ok.test">link</a>.</p><ul><li>one</li></ul><ol start="3" type="a"><li>three</li></ol><blockquote><p>q</p></blockquote><img src="/a.png" alt="A" width="10" height="20" />';

    expect(sanitizeRichText(html)).toBe(html);
  });

  it("is exactly as strict as the editor's own output allows, for any content", () => {
    const hostile =
      '<script>alert(1)</script><p onclick="x()" style="color:red">hi</p><a href="javascript:alert(1)">j</a><a href="//evil.test">p</a><iframe src="https://x.test"></iframe><img src="javascript:alert(1)" onerror="x()"><div>d</div><input type="checkbox"><label>l</label><span>s</span>';
    const result = sanitizeRichText(hostile);

    expect(result).not.toMatch(
      /script|onclick|onerror|style=|javascript:|evil|iframe/,
    );
    expect(result).not.toMatch(/<(div|input|label|span)/);
  });

  it("strips checklist markup down to plain list text", () => {
    const result = sanitizeRichText(CHECKLIST);

    expect(result).not.toMatch(/<(input|label|span|div)|data-/);
    expect(result).toContain("Buy milk");
    expect(result).toContain("<ul>");
  });

  it("is the same allowlist the checklist option extends", () => {
    const base = getRichTextSanitizeOptions();
    const withChecklist = getRichTextSanitizeOptions({ checklist: true });

    expect(withChecklist.allowedTags).toEqual(
      expect.arrayContaining(base.allowedTags as string[]),
    );
  });
});

describe("sanitizeRichText with the checklist", () => {
  const clean = (html: string) => sanitizeRichText(html, { checklist: true });

  it("keeps the checklist and each item's checked state", () => {
    expect(clean(CHECKLIST)).toBe(CHECKLIST);
  });

  it("keeps the state of an unchecked and of a checked item apart", () => {
    const result = clean(CHECKLIST);

    expect(result.match(/data-checked="true"/g)).toHaveLength(1);
    expect(result.match(/data-checked="false"/g)).toHaveLength(1);
    expect(result.match(/checked="checked"/g)).toHaveLength(1);
  });

  it("still removes scripts and event handlers", () => {
    const result = clean(
      `<script>alert(1)</script>${CHECKLIST.replace(
        "<label>",
        '<label onclick="x()">',
      ).replace(
        '<input type="checkbox"',
        '<input onfocus="x()" type="checkbox"',
      )}`,
    );

    expect(result).not.toMatch(/script|onclick|onfocus|alert/);
    expect(result).toContain('data-type="taskList"');
  });

  it("makes an input an inert checkbox whatever it was", () => {
    const result = clean(
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox" formaction="https://evil.test" name="n" value="v"></label><div><p>x</p></div></li></ul>',
    );

    expect(result).toContain('type="checkbox"');
    expect(result).toContain('disabled="disabled"');
    expect(result).not.toMatch(/formaction|name=|value=|evil/);
  });

  it("does not let an input be anything but a checkbox", () => {
    const result = clean('<input type="text" value="x"><input type="file">');

    expect(result).not.toContain("<input");
  });

  it("drops marking attributes with values the editor never writes", () => {
    const result = clean(
      '<ul data-type="evil"><li data-type="taskItem" data-checked="yes">a</li></ul>',
    );

    expect(result).toContain("<ul>");
    expect(result).not.toContain("evil");
    expect(result).not.toContain("data-checked");
  });

  it("drops attributes the checklist does not allow", () => {
    const result = clean(
      '<ul data-type="taskList" class="c" style="x:y" id="i"><li data-type="taskItem" data-checked="true" class="c">a</li></ul>',
    );

    expect(result).not.toMatch(/class=|style=|id=/);
  });

  it("drops a checkbox outside a task item, with the name it stored", () => {
    const result = clean(
      '<p>text<input type="checkbox" aria-label="SPOOF1"></p>',
    );

    expect(result).not.toContain("SPOOF1");
    expect(result).not.toContain("<input");
  });

  it("drops a checkbox in a list item that is not a task item", () => {
    const result = clean(
      '<ul><li><label><input type="checkbox" aria-label="SPOOF2">words</label></li></ul>',
    );

    expect(result).not.toContain("SPOOF2");
    expect(result).not.toContain("<input");
  });

  it("drops an overlong checkbox name", () => {
    const result = clean(
      `<input type="checkbox" aria-label="${"a".repeat(600)}">`,
    );

    expect(result).not.toContain("aria-label");
  });

  it("empties the label of a task item and names the checkbox from the item's own text", () => {
    const result = clean(
      '<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox" aria-label="spoof"><span>hidden text</span></label><div><p>Buy milk</p></div></li></ul>',
    );

    expect(result).toBe(
      '<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox" disabled="disabled" aria-label="Buy milk" /><span></span></label><div><p>Buy milk</p></div></li></ul>',
    );
    expect(result).not.toMatch(/spoof|hidden text/);
  });

  it("keeps no text, image or link a stored value put in a label", () => {
    const result = clean(
      '<ul data-type="taskList"><li data-type="taskItem"><label>loose<input type="checkbox"><a href="/x">link</a><img src="/a.png" alt="spoof"><span><strong>bold</strong></span></label><div><p>Real</p></div></li></ul>',
    );

    expect(result).not.toMatch(/loose|link|spoof|bold|<img|<a /);
    expect(result).toContain('aria-label="Real"');
  });

  it("names each checkbox from its own item, not from a neighbor", () => {
    const result = clean(CHECKLIST.replaceAll("Pack tent", "Pack tent now"));

    expect(result).toContain('aria-label="Buy milk"');
    expect(result).toContain('aria-label="Pack tent now"');
    expect(result).not.toContain('aria-label="Pack tent" ');
  });

  it("names a checkbox from the text of formatted content and joins its paragraphs", () => {
    const result = clean(
      '<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Buy <strong>fresh</strong> milk</p><p>and  eggs</p></div></li></ul>',
    );

    expect(result).toContain('aria-label="Buy fresh milk and eggs"');
  });

  it("leaves a checkbox with no item text unnamed instead of keeping a stored name", () => {
    const result = clean(
      '<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox" aria-label="spoof"><span></span></label><div></div></li></ul>',
    );

    expect(result).not.toContain("aria-label");
  });

  it("escapes quotes and entities in the name and cuts a long one", () => {
    const quoted = clean(
      '<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Say "hi" &amp; go</p></div></li></ul>',
    );
    const long = clean(
      `<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>${"a".repeat(700)}</p></div></li></ul>`,
    );

    expect(quoted).toContain('aria-label="Say &quot;hi&quot; &amp; go"');
    expect(long).toContain(`aria-label="${"a".repeat(500)}"`);
  });

  it("names a nested item's checkbox from its own text and the outer one from its own", () => {
    const result = clean(
      '<ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Outer</p><ul data-type="taskList"><li data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Inner</p></div></li></ul></div></li></ul>',
    );

    expect(result.match(/aria-label="Outer"/g)).toHaveLength(1);
    expect(result.match(/aria-label="Inner"/g)).toHaveLength(1);
  });

  it("is a plain sanitize-html call, so the options can be reused", () => {
    expect(
      sanitizeHtml(CHECKLIST, getRichTextSanitizeOptions({ checklist: true })),
    ).toBe(CHECKLIST);
  });
});
