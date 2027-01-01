import { PrintDocument } from "./print-document.js";

/** A cover, a contents page and two sections; each section starts a new page when printed. */
export const BasicPrintDocument = () => (
  <PrintDocument
    cover={<h1>House guide</h1>}
    toc="Contents"
    runningTitle="Northwind · House guide"
    sections={[
      {
        id: "wifi",
        title: "Wi-Fi",
        content: <p>Ask the owner for the network details.</p>,
      },
      {
        id: "trash",
        title: "Trash",
        content: <p>The bins go out on Tuesday evening.</p>,
      },
    ]}
  />
);

/** Without a cover or a contents heading it is just the sections, one per page. */
export const SectionsOnlyPrintDocument = () => (
  <PrintDocument
    sections={[
      { id: "arrival", title: "Arrival", content: <p>Check-in is at 4pm.</p> },
    ]}
  />
);
