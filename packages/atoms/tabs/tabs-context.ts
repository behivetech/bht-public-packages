import { createContext, useContext } from "react";

/** What `Tabs` shares with its `Tab` children: the selected value. */
export const TabsContext = createContext<string | undefined>(undefined);

/** The value of the selected tab, read by `Tab` to set its `--selected` modifier. */
export const useSelectedTab = () => useContext(TabsContext);
