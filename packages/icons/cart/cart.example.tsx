import { CartIcon } from "./cart.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CartIconSizes = () => (
  <>
    <CartIcon size="sm" />
    <CartIcon />
    <CartIcon size="lg" />
    <CartIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCartIcon = () => <CartIcon titleAccess="Cart" />;
