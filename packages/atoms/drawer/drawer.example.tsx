import { Drawer } from "./drawer.js";

export const BasicDrawer = () => (
  <Drawer onClose={() => {}} title="Add Block" placement="right" padding="md">
    Panel content
  </Drawer>
);

export const DrawerWithoutTitle = () => (
  <Drawer onClose={() => {}} placement="right" padding="md">
    Panel content, no header
  </Drawer>
);

export const NonBlockingRightPanelDrawer = () => (
  <Drawer
    onClose={() => {}}
    title="Block"
    placement="right"
    backdrop={false}
    padding="md"
  >
    Non-blocking side panel content
  </Drawer>
);

export const BottomSheetDrawer = () => (
  <Drawer onClose={() => {}} title="Filters" placement="bottom" padding="md">
    Slides up from the bottom edge
  </Drawer>
);
