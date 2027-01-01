import { useState } from "react";
import { Button } from "@behivetech/atoms.button";
import { ConfirmDialog } from "./confirm-dialog.js";

export const BasicConfirmDialog = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete page
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete page"
        message='Are you sure you want to delete "About Us"? This cannot be undone.'
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => console.log("confirmed delete")}
      />
    </>
  );
};
