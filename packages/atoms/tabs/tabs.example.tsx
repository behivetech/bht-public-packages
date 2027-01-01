import { Tab, TabList, TabPanel, Tabs } from "./index.js";

/** Two tabs, each showing its own panel. The arrow keys move between the tabs. */
export const BasicTabs = () => (
  <Tabs defaultValue="choose">
    <TabList aria-label="Add an image">
      <Tab value="choose">Choose</Tab>
      <Tab value="upload">Upload</Tab>
    </TabList>
    <TabPanel value="choose">Pick an image from the library.</TabPanel>
    <TabPanel value="upload">Upload a new image.</TabPanel>
  </Tabs>
);
