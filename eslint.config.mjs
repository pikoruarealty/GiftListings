import { FlatCompat } from '@eslint/eslintrc';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      '.next-*/**',
      'screens/**',
      'node_modules/**',
      'coverage/**',
      'design/**',
      'next-env.d.ts',
      'theme/gift/gift.*',
      'theme/gift/*.doc.mjs',
    ],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': ['warn', { prefer: 'type-imports' }],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Literal[value=/^https?:\\/\\/(lh3\\.googleusercontent\\.com|picsum\\.photos)/]',
          message:
            'No hot-linked third-party images. Use components/ui/ProjectImage with a local asset.',
        },
      ],
    },
  },
  {
    // The data boundary: only the data layer itself may touch mock implementations or seed JSON.
    files: [
      'app/**/*.{ts,tsx}',
      'components/**/*.{ts,tsx}',
      'lib/**/*.{ts,tsx}',
      'hooks/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/data/mock',
                '@/data/mock/*',
                '@/data/seed',
                '@/data/seed/*',
                '@/data/real/*',
                '@/data/db',
                '@/data/db/*',
                '**/data/db/**',
                '**/data/mock/**',
                '**/data/seed/**',
                '**/data/real/**',
              ],
              message:
                'Do not import mock data or seed JSON directly. Get repositories from @/data (the factory in data/index.ts).',
            },
            {
              group: ['@astryxdesign/*'],
              message:
                'Import Astryx only inside components/ui (our wrappers). Screens use our own components.',
            },
          ],
        },
      ],
    },
  },
  {
    // Allowed to import Astryx: our wrapper kit, the root providers and the admin's components.
    files: [
      'components/ui/**/*.{ts,tsx}',
      'components/providers/**/*.{ts,tsx}',
      'components/admin/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/data/mock',
                '@/data/mock/*',
                '@/data/seed',
                '@/data/seed/*',
                '@/data/real/*',
                '@/data/db',
                '@/data/db/*',
                '**/data/db/**',
                '**/data/mock/**',
                '**/data/seed/**',
                '**/data/real/**',
              ],
              message: 'Do not import mock data or seed JSON directly.',
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
