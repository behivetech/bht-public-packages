import { SidebarLayout } from "./sidebar-layout.js";

export const BasicSidebarLayout = () => (
  <SidebarLayout sidebar={<nav>Sidebar</nav>} topbar={<header>Topbar</header>}>
    Page content
  </SidebarLayout>
);
