import { configs } from '@thestralui/eslint-plugin'
import parser from '@typescript-eslint/parser'

export default [
  {
    ignores: [
      '**/.next/**',
      '**/.expo/**',
      '**/dist/**',
      '**/ios/**',
      '**/android/**',
      '**/next-env.d.ts',
    ],
  },
  { files: ['**/*.{ts,tsx}'], languageOptions: { parser } },
  {
    ...configs.app,
    files: ['apps/**/*.{js,jsx,ts,tsx}', 'packages/**/*.{js,jsx,ts,tsx}'],
  },
  {
    files: ['apps/next/app/layout.tsx'],
    rules: { 'thestralui/no-host-elements': ['error', { allow: ['html', 'body'] }] },
  },
]
