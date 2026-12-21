import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const domainImportGuard = {
  paths: [
    {
      name: 'class-validator',
      message:
        'Domain layer must stay framework-free. Enforce invariants with plain TypeScript, not class-validator.',
    },
    {
      name: 'class-transformer',
      message:
        'Domain layer must stay framework-free. Do not use class-transformer inside domain/.',
    },
  ],
  patterns: [
    {
      group: ['@nestjs', '@nestjs/*', '@nestjs/**'],
      message: 'Domain layer must not import NestJS. Keep domain/ pure TypeScript.',
    },
    {
      group: ['@mikro-orm', '@mikro-orm/*', '@mikro-orm/**'],
      message: 'Domain layer must not import MikroORM. Persistence belongs in infrastructure/.',
    },
    {
      group: [
        '**/application',
        '**/application/**',
        '**/infrastructure',
        '**/infrastructure/**',
        '**/interface',
        '**/interface/**',
        'application/**',
        'infrastructure/**',
        'interface/**',
      ],
      message:
        'Domain layer must not import application/, infrastructure/, or interface/. Dependencies point inward.',
    },
  ],
};

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'eslint.config.mjs'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  eslintConfigPrettier,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
      globals: {
        ...globals.node,
        ...globals.jest,
      },
    },
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/modules/*/domain/**/*.ts', 'src/shared/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', domainImportGuard],
    },
  },
);
