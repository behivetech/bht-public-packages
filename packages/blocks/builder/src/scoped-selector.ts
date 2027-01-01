import {
  isUnsafeSelector,
  UNSAFE_SELECTOR_REASON,
} from "@behivetech/blocks.core/build";
import { failAt, type Where } from "./build-error.js";

/** `key` with every `&` replaced by the node's selector (contract 4.5), refused when it could leave the block or end its rule. */
export const scopedSelector = (
  key: string,
  selector: string,
  where: Where,
): string => {
  if (isUnsafeSelector(key)) {
    throw failAt(where, UNSAFE_SELECTOR_REASON);
  }

  return key.replaceAll("&", selector);
};
