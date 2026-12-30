import iobrokerConfig from '@iobroker/eslint-config';

export default [
  ...iobrokerConfig,
  {
    ignores: ['build/**', 'node_modules/**', 'admin/ui.js', 'admin/assets/**', 'dist/**'],
  },
  {
    files: ['src/**/*.ts', 'ui/**/*.tsx', 'test/**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: ['./tsconfig.json', './tsconfig.ui.json', './tsconfig.test.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Keep inherited ioBroker safety rules; style reformatting is a separate change.
      'prettier/prettier': 'off',
      'prefer-template': 'off',
      'curly': 'off',
      'brace-style': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      'jsdoc/require-jsdoc': 'off',
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];
