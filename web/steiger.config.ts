import fsd from '@feature-sliced/steiger-plugin';
import { defineConfig } from 'steiger';

export default defineConfig([
  ...fsd.configs.recommended,

  // You only want layer/slice and public API checks, so turn off the
  // opinionated structure rules. Re-enable any you find useful.
  {
    rules: {
      'fsd/insignificant-slice': 'off',
      'fsd/excessive-slicing': 'off',
      'fsd/ambiguous-slice-names': 'off',
      'fsd/inconsistent-naming': 'off',
      'fsd/repetitive-naming': 'off',
      'fsd/segments-by-purpose': 'off',
      'fsd/shared-lib-grouping': 'off',
      'fsd/no-segmentless-slices': 'off',
    },
  },

  // shadcn files are imported by path (@/shared/ui/shadcn/button)
  {
    files: ['./src/shared/**'],
    rules: {
      'fsd/public-api': 'off',
      'fsd/no-public-api-sidestep': 'off',
    },
  },

  { ignores: ['**/*.gen.ts'] },
]);
