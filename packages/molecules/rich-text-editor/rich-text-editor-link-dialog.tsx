import { type FormEvent, useId, useState } from "react";

import { Button } from "@behivetech/atoms.button";
import { Modal } from "@behivetech/atoms.modal";
import { TextField } from "@behivetech/atoms.text-field";
import { FormField } from "@behivetech/forms.form-field";
import { normalizeLinkHref } from "./link-href.js";
import type { RichTextEditorLabels } from "./rich-text-editor-labels.js";
import "./rich-text-editor-link-dialog.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { richTextEditorLinkDialog } from "./rich-text-editor-link-dialog.block.web";

export interface LinkDialogValue {
  /** Visible text of the link; empty means "use the address" */
  text: string;
  /** Validated, trimmed address */
  href: string;
}

export interface RichTextEditorLinkDialogProps {
  /** Text prefilled from the selection */
  initialText: string;
  /** Address prefilled when the caret is already in a link */
  initialHref: string;
  /** Shows "Remove link", only when the caret is in a link */
  canRemove: boolean;
  labels: RichTextEditorLabels;
  /** Called with the validated values when the form is submitted */
  onSave: (value: LinkDialogValue) => void;
  /** Called when the user removes the link */
  onRemove: () => void;
  /** Called on Cancel, Escape, backdrop click or the close button */
  onClose: () => void;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof richTextEditorLinkDialog>;
}

/**
 * The small dialog the toolbar's Link button opens, on `Modal`. Enter submits,
 * Escape cancels, and focus starts in Address. An address that is not an
 * allowed link shows an inline error and the dialog stays open.
 */
export const RichTextEditorLinkDialog = ({
  initialText,
  initialHref,
  canRemove,
  labels,
  onSave,
  onRemove,
  onClose,
  styles,
}: RichTextEditorLinkDialogProps) => {
  const [rootProps, childProps] = useBlock(
    richTextEditorLinkDialog,
    {},
    { styles },
  );
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const [text, setText] = useState(initialText);
  const [href, setHref] = useState(initialHref);
  const [hasError, setHasError] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizeLinkHref(href);

    setHasError(normalized === null);
    if (normalized !== null) {
      onSave({ text: text.trim(), href: normalized });
    }
  };

  return (
    // Modal's content portals to body, so the ghost-label color is set through its className.
    <Modal
      {...rootProps}
      title={labels.linkTitle}
      headingLevel={2}
      padding="md"
      onClose={onClose}
    >
      <form {...childProps("form")} onSubmit={handleSubmit} noValidate>
        <FormField label={labels.linkText} htmlFor={`${fieldId}-text`}>
          <TextField
            id={`${fieldId}-text`}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </FormField>
        <FormField
          label={labels.linkAddress}
          htmlFor={`${fieldId}-address`}
          hint={<span id={hintId}>{labels.linkAddressHint}</span>}
          error={
            hasError ? (
              <span id={errorId}>{labels.linkAddressError}</span>
            ) : undefined
          }
          required
        >
          <TextField
            name="address"
            required
            aria-describedby={hasError ? errorId : hintId}
            // Focus starts in the one required field. Radix leaves focus alone when it is already inside the dialog.
            autoFocus
            id={`${fieldId}-address`}
            type="url"
            inputMode="url"
            value={href}
            invalid={hasError}
            onChange={(event) => {
              setHref(event.target.value);
              setHasError(false);
            }}
          />
        </FormField>
        <div {...childProps("actions")}>
          {canRemove && (
            <Button type="button" variant="ghost" onClick={onRemove}>
              {labels.linkRemove}
            </Button>
          )}
          <div {...childProps("mainActions")}>
            <Button type="button" variant="ghost" onClick={onClose}>
              {labels.linkCancel}
            </Button>
            <Button type="submit" variant="primary">
              {labels.linkSave}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
