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
    files: [
      'app/admin/**/*.{ts,tsx}',
      'app/dashboard/**/*.{ts,tsx}',
      'app/check-in/**/*.{ts,tsx}',
      'app/judge/**/*.{ts,tsx}',
      'components/admin/**/*.{ts,tsx}',
      'components/dashboard/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'three',
                'three/*',
                '@react-three/*',
                '@/components/world/*',
                '@/lib/world/*',
                'r3f-perf',
              ],
              message:
                'Admin, dashboard, and scanner bundles must remain isolated and never import Three.js or 3D world modules.',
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
