import { Button } from "@behivetech/atoms.button";
import { Link } from "@behivetech/atoms.link";
import { InfoIcon } from "@behivetech/icons.info";
import { KeyIcon } from "@behivetech/icons.key";
import { FileTextIcon } from "@behivetech/icons.file-text";
import { BoxIcon } from "@behivetech/icons.box";
import { PageState } from "./page-state.js";

/** A page whose shape is not known yet: a spinner and text, announced politely. */
export const LoadingPageState = () => (
  <PageState variant="loading" title="Loading notes" />
);

/** An error carries a support reference and moves focus to its title. */
export const ErrorPageState = () => (
  <PageState
    variant="error"
    icon={<InfoIcon size="lg" />}
    title="Notes could not be loaded"
    description="Something went wrong on our side. Try again, and quote the reference if it keeps happening."
    reference="Reference: 7f3a9c"
    actions={<Button>Try again</Button>}
  />
);

/** No access, with the way out: home or another organization. */
export const NoAccessPageState = () => (
  <PageState
    variant="no-access"
    icon={<KeyIcon size="lg" />}
    title="You do not have access to Notes"
    description="Notes is turned off for Camp Greenwood. Ask an administrator, or switch organization."
    actions={
      <>
        <Button>Go to home</Button>
        <Link href="/switch" variant="standalone">
          Switch organization
        </Link>
      </>
    }
  />
);

/** Not found. */
export const NotFoundPageState = () => (
  <PageState
    variant="not-found"
    icon={<FileTextIcon size="lg" />}
    title="We could not find that page"
    description="It may have moved, or the address may be mistyped."
    actions={<Button>Go to home</Button>}
  />
);

/** Empty: nothing yet, with the action that starts it. */
export const EmptyPageState = () => (
  <PageState
    variant="empty"
    icon={<BoxIcon size="lg" />}
    title="No notes yet"
    description="Notes you write show up here."
    actions={<Button>Add note</Button>}
  />
);
