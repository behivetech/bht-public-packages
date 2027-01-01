import { Button } from "@behivetech/atoms.button";
import { Toast, showToast } from "./toast.js";

export const BasicToast = () => (
  <>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      <Button
        variant="secondary"
        onClick={() =>
          showToast({ title: "Saved", description: "Your changes were saved." })
        }
      >
        Show info toast
      </Button>
      <Button
        variant="secondary"
        onClick={() => showToast({ title: "Published", variant: "success" })}
      >
        Show success toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          showToast({ title: "Reservation expires soon", variant: "warning" })
        }
      >
        Show warning toast
      </Button>
      <Button
        variant="secondary"
        onClick={() => showToast({ title: "Failed to save", variant: "error" })}
      >
        Show error toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          showToast({
            title: "Structure moved",
            action: {
              label: "Undo",
              onClick: () => showToast({ title: "Move undone" }),
            },
          })
        }
      >
        Show toast with an action
      </Button>
    </div>
    <Toast />
  </>
);
