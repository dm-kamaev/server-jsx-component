const tseslint = require('typescript-eslint');
const promise = require('eslint-plugin-promise');
const newWithError = require('eslint-plugin-new-with-error');

module.exports = tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: { promise, 'new-with-error': newWithError },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-namespace': 'off',
      'promise/catch-or-return': 'error',
      'new-with-error/new-with-error': 'error',
    },
  },
);
