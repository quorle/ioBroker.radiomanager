import iobrokerConfig from '@iobroker/eslint-config';

export default [
  ...iobrokerConfig,
  {
    ignores: ['build/**', 'node_modules/**', 'admin/ui.js', 'admin/assets/**', 'dist/**'],
  },
  {
    files: ['src/**/*.ts', 'ui/**/*.tsx', 'test/**/*.ts'],
    rules: {
      'jsdoc/require-jsdoc': 'off',
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];
