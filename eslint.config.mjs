import tseslint from 'typescript-eslint';
export default [
    { ignores: ['build/**', 'node_modules/**', 'admin/assets/**'] },
    ...tseslint.configs.recommended,
    { files: ['src/**/*.ts'], rules: { '@typescript-eslint/no-namespace': 'off', '@typescript-eslint/no-require-imports': 'off' } }
];
