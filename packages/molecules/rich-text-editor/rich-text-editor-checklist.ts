import { Extension, mergeAttributes, type Extensions } from "@tiptap/react";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Fragment, type Node as ProseMirrorNode } from "@tiptap/pm/model";
import {
  type EditorState,
  Plugin,
  PluginKey,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { getChecklistOrder } from "./checklist-order.js";

/** What happened to an item when its box changed, for the screen reader announcement. */
export interface ChecklistChange {
  /** Whether the box is now checked */
  checked: boolean;
  /** Whether the item changed place */
  moved: boolean;
  /** The item's text, empty for an empty item */
  text: string;
}

export interface ChecklistOptions {
  /** Whether a changed item moves (checked to the end, unchecked back above the checked items) */
  sink: boolean;
  /** Class put on the item that just moved, for the short move animation */
  movedClass: string;
  /** Called after a box changes, to announce it */
  onChange: (change: ChecklistChange) => void;
  /** The accessible name of an item's checkbox, from its text */
  checkboxLabel: (text: string) => string;
}

interface MovedRange {
  from: number;
  to: number;
}

const sinkKey = new PluginKey<MovedRange | null>("checklistSink");

/**
 * Whether a transaction came from the reader. The outside-value sync
 * (`setContent` with `emitUpdate: false`) carries `preventUpdate`, and undo and
 * redo carry the history plugin's meta; neither is a tick, so neither moves an
 * item or is announced.
 */
const isReaderChange = (transaction: Transaction): boolean =>
  transaction.getMeta("preventUpdate") !== true &&
  transaction.getMeta("addToHistory") !== false &&
  transaction.getMeta("history$") === undefined;

/** The task item whose box changed, as the position of its list and its index in it. */
interface ToggledItem {
  listPos: number;
  index: number;
}

/**
 * Finds the one item whose box changed between two documents of the same size.
 * A change to more than one item (a paste, a programmatic reset) is not a
 * click on a box, so nothing is returned and nothing moves.
 */
const findToggledItem = (
  before: ProseMirrorNode,
  after: ProseMirrorNode,
): ToggledItem | null => {
  const found: ToggledItem[] = [];

  after.descendants((node, pos) => {
    if (node.type.name === "taskList") {
      const previous = before.nodeAt(pos);
      const isSameList =
        previous?.type === node.type &&
        previous.childCount === node.childCount &&
        previous.textContent === node.textContent;

      if (isSameList) {
        node.forEach((item, _offset, index) => {
          if (item.attrs.checked !== previous.child(index).attrs.checked) {
            found.push({ listPos: pos, index });
          }
        });
      }
    }

    return node.type.name !== "taskList";
  });

  return found.length === 1 ? (found[0] ?? null) : null;
};

/** The sizes of the items, as the offset each starts at inside the list's content. */
const getOffsets = (items: ProseMirrorNode[]): number[] =>
  items.reduce<number[]>(
    (offsets, item, index) => [
      ...offsets,
      (offsets[index - 1] ?? 0) + (items[index - 1]?.nodeSize ?? 0),
    ],
    [],
  );

/**
 * Builds the function that carries a document position inside a list to where
 * its text lands once the items are reordered. Positions outside the list's
 * content stay as they are.
 */
const getRemap = (
  items: ProseMirrorNode[],
  order: number[],
  start: number,
): ((position: number) => number) => {
  const oldOffsets = getOffsets(items);
  const newOffsets = getOffsets(order.map((from) => items[from]!));
  const total = items.reduce((sum, item) => sum + item.nodeSize, 0);
  const newOffsetOf = order.reduce<number[]>((byOldIndex, from, to) => {
    const next = [...byOldIndex];
    next[from] = newOffsets[to] ?? 0;

    return next;
  }, []);

  return (position) => {
    const relative = position - start;
    const holder = oldOffsets.filter((offset) => offset <= relative).length - 1;
    const isInside = relative >= 0 && relative < total && holder >= 0;

    return isInside
      ? start +
          (newOffsetOf[holder] ?? 0) +
          (relative - (oldOffsets[holder] ?? 0))
      : position;
  };
};

/**
 * Reorders the items of one list so the one whose box changed sits where the
 * rule puts it, and carries the selection with the text it was in. Returns
 * null when the item stays.
 */
const moveItem = (state: EditorState, { listPos, index }: ToggledItem) => {
  const list = state.doc.nodeAt(listPos);
  const items: ProseMirrorNode[] = [];
  list?.forEach((item) => items.push(item));
  const order = getChecklistOrder(
    items.map((item) => Boolean(item.attrs.checked)),
    index,
  );
  const stays = order.every((from, to) => from === to);
  let transaction: Transaction | null = null;

  if (list && !stays) {
    const start = listPos + 1;
    const remap = getRemap(items, order, start);
    const movedFrom = remap(start + getOffsets(items)[index]!);
    const { anchor, head } = state.selection;

    transaction = state.tr.replaceWith(
      start,
      start + list.content.size,
      Fragment.fromArray(order.map((from) => items[from]!)),
    );
    if (state.selection instanceof TextSelection) {
      transaction.setSelection(
        TextSelection.create(transaction.doc, remap(anchor), remap(head)),
      );
    }
    transaction.setMeta(sinkKey, {
      from: movedFrom,
      to: movedFrom + items[index]!.nodeSize,
    });
  }

  return transaction;
};

/**
 * The checklist behavior, as a plugin: when one item's box changes, the item
 * moves (see `getChecklistOrder`), the move gets a decoration for the short
 * animation, and `onChange` is told so it can be announced. It acts only on a
 * change that leaves the document the same size, which is what ticking a box
 * does and typing, pasting and splitting do not.
 */
const Checklist = Extension.create<ChecklistOptions>({
  name: "checklist",
  // Above the hard break's own Mod-Enter, which this passes on outside a checklist.
  priority: 200,

  addKeyboardShortcuts() {
    return {
      // The keyboard way to tick the item the caret is in.
      "Mod-Enter": () => {
        const isInItem = this.editor.isActive("taskItem");
        const { checked } = this.editor.getAttributes("taskItem");

        return (
          isInItem &&
          this.editor.commands.updateAttributes("taskItem", {
            checked: !checked,
          })
        );
      },
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;

    return [
      new Plugin<MovedRange | null>({
        key: sinkKey,
        state: {
          init: () => null,
          apply: (transaction, value) =>
            transaction.getMeta(sinkKey) ??
            (transaction.docChanged ? null : value),
        },
        props: {
          decorations: (state) => {
            const range = sinkKey.getState(state);

            return range
              ? DecorationSet.create(state.doc, [
                  Decoration.node(range.from, range.to, {
                    class: options.movedClass,
                  }),
                ])
              : null;
          },
        },
        appendTransaction: (transactions, oldState, newState) => {
          const isOwn = transactions.some((tr) => tr.getMeta(sinkKey));
          const isToggle =
            !isOwn &&
            transactions.some((tr) => tr.docChanged) &&
            transactions.every(isReaderChange) &&
            oldState.doc.content.size === newState.doc.content.size;
          const toggled = isToggle
            ? findToggledItem(oldState.doc, newState.doc)
            : null;
          let transaction: Transaction | null = null;

          if (toggled) {
            const item = newState.doc
              .nodeAt(toggled.listPos)
              ?.child(toggled.index);
            transaction = options.sink ? moveItem(newState, toggled) : null;
            // Told after the change has been dispatched, not inside it.
            queueMicrotask(() =>
              options.onChange({
                checked: Boolean(item?.attrs.checked),
                moved: transaction !== null,
                text: item?.textContent ?? "",
              }),
            );
          }

          return transaction;
        },
      }),
    ];
  },
});

/**
 * A task item that stores a disabled, named checkbox, so stored HTML reads
 * correctly to a screen reader in `RichText` and the sanitizer only has to
 * allow a disabled checkbox. The editor's own node view is TipTap's.
 */
const SafeTaskItem = TaskItem.extend({
  renderHTML({ node, HTMLAttributes }) {
    const name = this.options.a11y?.checkboxLabel?.(node, node.attrs.checked);

    return [
      "li",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        "data-type": this.name,
      }),
      [
        "label",
        [
          "input",
          {
            type: "checkbox",
            disabled: "disabled",
            "aria-label": name ?? null,
            checked: node.attrs.checked ? "checked" : null,
          },
        ],
        ["span"],
      ],
      ["div", 0],
    ];
  },
});

/**
 * The extensions that make a checklist: the list and its items, the Ctrl+Shift+9
 * toggle TipTap's task list brings, and the behavior above.
 *
 * @param options - Whether items move, the animation class, and the callbacks.
 */
export const buildChecklistExtensions = (
  options: ChecklistOptions,
): Extensions => [
  TaskList,
  SafeTaskItem.configure({
    a11y: { checkboxLabel: (node) => options.checkboxLabel(node.textContent) },
  }),
  Checklist.configure(options),
];
