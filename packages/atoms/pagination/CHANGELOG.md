# @behivetech/atoms.pagination

## 0.1.0

### Minor Changes

- 287a705: New `Pagination` for a list or a table: the rows on show out of the total ("26–50 of 112"), a rows-per-page choice and previous and next page buttons, with no numbered pages. It is controlled (`total`, `page`, `pageSize`, `pageSizeOptions`, one `action(page, pageSize)`), shows a spinner beside the position while `pending`, goes inert when `disabled`, is a navigation landmark named by `label`, and has a compact layout for a phone. Its texts are English by default and come from `labels` for translation. It has web and React Native renderers.

### Patch Changes

- Updated dependencies [41e3368]
- Updated dependencies [5787871]
  - @behivetech/atoms.button@1.2.1
  - @behivetech/atoms.select@1.1.5
  - @behivetech/blocks.core@0.4.1
  - @behivetech/atoms.spinner@1.1.5
  - @behivetech/icons.arrow-left@1.1.1
  - @behivetech/icons.arrow-right@1.1.1
