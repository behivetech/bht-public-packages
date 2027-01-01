/** A stylesheet of root, child and modifier rules, with states, positions, media, `web` selectors and keyframes. */
export const FLAT = `.Demo {
  display: flex;
  gap: var(--spacing-2, 0.5rem);
  padding: var(--spacing-2, 0.5rem) var(--spacing-4, 1rem);
  border: 1px solid var(--md-sys-color-outline, #777777);
  border-radius: var(--md-sys-shape-corner-medium, 12px);
  color: var(--md-sys-color-on-surface, var(--color-text));
  background: var(--md-sys-color-surface, #fff);
  font-weight: 500;
  cursor: pointer;
  transition: opacity var(--md-sys-motion-duration-short-2, 100ms)
    var(--md-sys-motion-easing-standard, ease);

  &__title {
    font-size: var(--md-sys-typescale-title-medium-size, 1rem);
    margin: 0;
  }

  &__icon {
    width: 1.5rem;
    height: 1.5rem;
  }

  &__title,
  &__icon {
    line-height: 1.25;
  }

  &:hover {
    background: var(--md-sys-color-surface-container, #eee);
    cursor: grab;
  }

  &:focus-visible {
    outline: 3px solid var(--md-sys-color-secondary, #615b71);
    outline-offset: 2px;
  }

  &:first-child {
    margin-top: 0;
  }

  &:not(:last-child) {
    margin-bottom: var(--spacing-3, 0.75rem);
  }

  &::after {
    content: "";
    position: absolute;
    inset: 0;
  }

  @media (min-width: 40rem) {
    padding: 2rem;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &--compact {
    &.Demo {
      padding: var(--spacing-1, 0.25rem);
    }

    .Demo {
      &__title {
        font-size: 0.875rem;
      }
    }
  }

  &--wide {
    &.Demo {
      width: 100%;

      &:hover {
        opacity: 0.9;
      }
    }

    .Demo {
      &__icon:hover {
        opacity: 0.5;
      }

      &__icon::before {
        content: "";
      }
    }
  }

  &--icon-only {
    &.Demo {
      padding: 0;
    }
  }

  &--disabled {
    &.Demo {
      opacity: 0.45;
      pointer-events: none;
      cursor: not-allowed;
    }
  }
}

@keyframes demo-spin {
  to {
    transform: rotate(360deg);
  }
}
`;
