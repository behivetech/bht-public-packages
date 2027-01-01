import { createContext, useContext } from "react";

/** What `Tabs` shares with its `Tab` and `TabPanel` children on native: the selected value, how a tab selects itself, and the id of each tab. */
export interface TabsState {
  /** The value of the selected tab */
  selected: string | undefined;
  /** Selects the tab of this value, and tells the owner of the value */
  select: (value: string) => void;
  /** The `nativeID` of the tab of this value, which its panel is named by */
  tabId: (value: string) => string;
}

const NO_TABS: TabsState = {
  selected: undefined,
  select: () => undefined,
  tabId: (value) => `tab-${value}`,
};

/** The native counterpart of the web `TabsContext`, which holds the selected value only (Radix owns the selecting there). */
export const TabsContext = createContext<TabsState>(NO_TABS);

/**
 * What a `TabList` shares with its tabs on native: the least width of each, the list's width divided by the number
 * of tabs, so tabs that fit are all equally wide and fill the row. Undefined until the list has been laid out, and
 * outside a list.
 */
export const TabListContext = createContext<number | undefined>(undefined);

/** The selected value and the select function of the enclosing `Tabs`, read by `Tab` and `TabPanel`. */
export const useTabs = () => useContext(TabsContext);
