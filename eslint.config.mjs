// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Inside a module, http, jobs and infra depend on the domain, and only http and
// jobs call the application. The *.module.ts files connect the layers.
const layer = (files, ...forbidden) => ({
  files,
  ignores: ['**/*.spec.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: forbidden.map(([regex, message]) => ({ regex, message })) },
    ],
  },
});

const LAYER_FOLDERS = '(domain|application|http|infra|jobs)';
const outer = (names, message) => [`(^|/)(${names})/`, message];
const modules = [
  `(^|/)modules/[^/]+/(${LAYER_FOLDERS}/|[^/]+\\.module$)`,
  'Code outside the modules cannot depend on them.',
];
const adapters = [
  '^(@prisma/client|bcrypt|sharp)$',
  'Only infra can use this library. Depend on a contract of the domain.',
];
const otherModuleInfra = [
  '^\\.\\./\\.\\./[^./]+/infra/',
  'The infra of a module is private. Move what is shared to src/infra.',
];

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
  layer(
    ['src/modules/*/domain/**'],
    outer('application|http|infra|jobs', 'The domain cannot depend on other layers.'),
    ['^[^.]', 'The domain cannot depend on libraries.'],
  ),
  layer(
    ['src/modules/*/application/**'],
    outer('http|infra|jobs', 'Use cases can only depend on the domain.'),
    [
      '^(?!\\.|node:|@nestjs/common$)',
      'Use cases cannot depend on libraries. Use a contract of the domain.',
    ],
  ),
  layer(
    ['src/modules/*/http/**'],
    outer('infra|jobs', 'http can only depend on the application and the domain.'),
    adapters,
  ),
  layer(
    ['src/modules/*/jobs/**'],
    outer('http', 'Jobs cannot depend on http.'),
    ['^\\.\\./infra/', 'Jobs can only depend on the application and the domain.'],
    otherModuleInfra,
    adapters,
  ),
  layer(
    ['src/modules/*/infra/**'],
    outer('application|http|jobs', 'infra can only depend on the domain.'),
    otherModuleInfra,
  ),
  layer(
    ['src/shared/**'],
    modules,
    outer('infra', 'shared cannot depend on infra.'),
    adapters,
  ),
  layer(['src/infra/**'], modules),
);
