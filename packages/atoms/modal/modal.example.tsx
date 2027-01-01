import { Button } from "@behivetech/atoms.button";
import { Modal } from "./modal.js";

export const BasicModal = () => (
  <Modal onClose={() => {}} title="Add Block" padding="md">
    Modal content
  </Modal>
);

export const ModalWithoutTitle = () => (
  <Modal onClose={() => {}} padding="md">
    Modal content, no header
  </Modal>
);

export const ModalWithFooter = () => (
  <Modal
    onClose={() => {}}
    title="Gallery image"
    padding="md"
    footer={
      <>
        <Button variant="ghost">Cancel</Button>
        <Button>Save</Button>
      </>
    }
  >
    Content that scrolls while the footer buttons stay in view.
  </Modal>
);
