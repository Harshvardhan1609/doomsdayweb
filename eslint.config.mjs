import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    files: ['components/**/*.{ts,tsx}', 'lib/supabase/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/lib/server/supabase/*',
                '@/lib/server/supabase/**',
                '@/lib/server/authz',
                '@/lib/server/data/*',
                '@/lib/server/data/**',
                '@/lib/server/rate-limit',
                '@/lib/server/logger',
                '@/lib/server/test-harness',
              ],
              message:
                'Client components and browser modules must never import server-only database, authz, or service-key modules.',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: [
      '.next/**',
      'out/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'next-env.d.ts',
    ],
  },
];

export default eslintConfig;
