import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import importX from 'eslint-plugin-import-x';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

export default defineConfig([
  globalIgnores(['dist', 'storybook-static', '.wrangler', '**/*.gen.ts']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    plugins: {
      import: importX,
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      semi: ['warn', 'always'],
      quotes: [
        'warn',
        'single',
        { avoidEscape: true, allowTemplateLiterals: true },
      ],
      'jsx-quotes': ['warn', 'prefer-double'],
      'simple-import-sort/imports': [
        'warn',
        {
          groups: [
            // side-effect imports
            ['^\\u0000'],
            // react first
            ['^react$', '^react-dom', '^react/'],
            // other external packages
            ['^@?\\w'],
            // FSD layers, top -> bottom
            ['^@/app'],
            ['^@/pages'],
            // ['^@/widgets'],
            ['^@/features'],
            ['^@/entities'],
            ['^@/shared'],
            // relative imports (parent, then sibling/index)
            ['^\\.\\.'],
            ['^\\.'],
            // styles last
            ['^.+\\.s?css$'],
          ],
        },
      ],
      'simple-import-sort/exports': 'warn',

      // --- Other importX rules (don't use import/order together with simple-import-sort) ---
      'import/first': 'warn',
      'import/newline-after-import': 'warn',
      'import/no-duplicates': 'warn',
    },
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['src/shared/ui/shadcn/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
]);
