import {
  type KeyboardEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@behivetech/atoms.button";
import { Tooltip } from "@behivetech/atoms.tooltip";
import {
  type ToolbarGroupId,
  type ToolbarItem,
  type ToolbarItemId,
} from "./rich-text-editor-items.js";
import type { RichTextEditorLabels } from "./rich-text-editor-labels.js";
import "./rich-text-editor-toolbar.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { richTextEditorToolbar } from "./rich-text-editor-toolbar.block.web";

const GROUP_ORDER: ToolbarGroupId[] = ["marks", "headings", "blocks", "insert"];

/** Where each navigation key lands, given the current index and the count. */
const KEY_TARGETS: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

export interface RichTextEditorToolbarProps {
  /** Id of the editing area the toolbar controls */
  controls?: string;
  /** Buttons to show, already filtered by `features` */
  items: ToolbarItem[];
  /** Which items are pressed right now */
  pressed: Partial<Record<ToolbarItemId, boolean>>;
  /** Item whose action is in flight, shown as a loading button */
  busyId?: ToolbarItemId;
  /** Disables every button, used before the editor mounts */
  disabled: boolean;
  labels: RichTextEditorLabels;
  /** Called with the item the user pressed */
  action: (item: ToolbarItem, button: HTMLButtonElement) => void;
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof richTextEditorToolbar>;
}

/**
 * The formatting toolbar: four groups of icon buttons that wrap as whole
 * groups. It is a single tab stop (roving tabindex); the arrow keys, Home and
 * End move between the buttons.
 */
export const RichTextEditorToolbar = ({
  controls,
  items,
  pressed,
  busyId,
  disabled,
  labels,
  action,
  className,
  styles,
}: RichTextEditorToolbarProps) => {
  const [rootProps, childProps] = useBlock(
    richTextEditorToolbar,
    {},
    { className, styles },
  );
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // `items` can shrink under a stored index; keep one button in the tab order.
  const tabStop = Math.min(activeIndex, items.length - 1);

  const groups = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: items.filter((item) => item.group === group),
      })).filter(({ items: groupItems }) => groupItems.length > 0),
    [items],
  );

  const moveFocus = useCallback((index: number) => {
    const buttons = toolbarRef.current?.querySelectorAll("button");
    const target = buttons?.[index];
    if (target) {
      setActiveIndex(index);
      target.focus();
    }
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const getTarget = KEY_TARGETS[event.key];

    if (getTarget) {
      event.preventDefault();
      moveFocus(getTarget(activeIndex, items.length));
    }
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={labels.toolbar}
      aria-controls={controls}
      {...rootProps}
      onKeyDown={handleKeyDown}
    >
      {groups.map(({ group, items: groupItems }) => (
        <div key={group} {...childProps("group")}>
          {groupItems.map((item) => {
            const index = items.indexOf(item);
            const isPressed = pressed[item.id] === true;
            const label = labels[item.label];
            const { Icon } = item;

            return (
              <Tooltip key={item.id} label={label}>
                <Button
                  type="button"
                  iconOnly
                  size="md"
                  variant={isPressed ? "primary" : "ghost"}
                  aria-label={label}
                  aria-pressed={item.action === "image" ? undefined : isPressed}
                  aria-keyshortcuts={item.shortcut}
                  aria-haspopup={item.action === "link" ? "dialog" : undefined}
                  disabled={disabled}
                  loading={busyId === item.id}
                  tabIndex={index === tabStop ? 0 : -1}
                  onFocus={() => setActiveIndex(index)}
                  onClick={(event) => action(item, event.currentTarget)}
                >
                  {Icon ? (
                    <Icon size="sm" />
                  ) : item.textLabel ? (
                    labels[item.textLabel]
                  ) : null}
                </Button>
              </Tooltip>
            );
          })}
        </div>
      ))}
    </div>
  );
};
