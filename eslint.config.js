const js = require('@eslint/js');

module.exports = [
  { ignores: ['**/test/*.js', '**/*.test.js', '**/test.js'] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'commonjs',
      globals: { process: 'readonly', Buffer: 'readonly' },
    },
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
];
