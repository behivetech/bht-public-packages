import { useState } from "react";
import { Button } from "@behivetech/atoms.button";
import { DropdownMenu } from "./dropdown-menu.js";

const siteItems = [
  { id: "site-1", label: "My Site" },
  { id: "site-2", label: "Second Site" },
  { id: "site-3", label: "Archived Site", disabled: true },
];

export const BasicDropdownMenu = () => {
  const [selected, setSelected] = useState("site-1");
  const selectedLabel = siteItems.find((item) => item.id === selected)?.label;

  return (
    <DropdownMenu
      trigger={<Button variant="secondary">{selectedLabel} ▾</Button>}
      items={siteItems}
      onSelect={setSelected}
    />
  );
};

export const ControlledDropdownMenu = () => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("site-1");
  const selectedLabel = siteItems.find((item) => item.id === selected)?.label;

  return (
    <>
      <p>Selected: {selectedLabel}</p>
      <DropdownMenu
        trigger={<Button variant="secondary">Toggle menu</Button>}
        items={siteItems}
        open={open}
        onOpenChange={setOpen}
        onSelect={(id) => {
          setSelected(id);
          setOpen(false);
        }}
      />
    </>
  );
};

const organizations = [
  { id: "org-1", label: "Northwind", icon: <span>N</span> },
  { id: "org-2", label: "Acme", icon: <span>A</span> },
  { id: "org-3", label: "Archived Org", icon: <span>A</span>, disabled: true },
];

export const ChoiceDropdownMenu = () => {
  const [selected, setSelected] = useState("org-1");
  const selectedLabel = organizations.find(
    (item) => item.id === selected,
  )?.label;

  return (
    <DropdownMenu
      trigger={<Button variant="secondary">{selectedLabel} ▾</Button>}
      items={organizations.map((item) => ({
        ...item,
        checked: item.id === selected,
      }))}
      onSelect={setSelected}
    />
  );
};
