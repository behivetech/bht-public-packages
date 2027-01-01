import { ArrowLeftIcon } from "@behivetech/icons.arrow-left";
import { Button } from "@behivetech/atoms.button";
import { Link } from "@behivetech/atoms.link";
import { PageHeader } from "./page-header.js";

/** A title alone. */
export const TitleOnlyPageHeader = () => <PageHeader title="Notes" />;

/** A description says what the page is for. */
export const DescribedPageHeader = () => (
  <PageHeader
    title="Notes"
    description="Everything your organization has written down, newest first."
  />
);

/** One action at the end of the title row. */
export const PageHeaderWithAction = () => (
  <PageHeader
    title="Notes"
    description="Everything your organization has written down."
    actions={<Button>Add note</Button>}
  />
);

/** Several actions; on a phone they wrap under the title. */
export const PageHeaderWithActions = () => (
  <PageHeader
    title="Notes"
    actions={
      <>
        <Button variant="secondary">Export</Button>
        <Button>Add note</Button>
      </>
    }
  />
);

/** A back link above the title. */
export const PageHeaderWithBack = () => (
  <PageHeader
    title="Weekend packing list"
    back={
      <Link href="/notes" variant="standalone">
        <ArrowLeftIcon size="sm" /> Back to notes
      </Link>
    }
  />
);
