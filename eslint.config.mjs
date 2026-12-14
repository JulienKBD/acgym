import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier'

const reglages = [
  {
    ignores: [
      '.next/',
      '.open-next/',
      '.wrangler/',
      '.superpowers/',
      'public/js/',
      'next-env.d.ts',
      'cloudflare-env.d.ts',
      'src/payload-types.ts',
      'src/migrations/',
      'src/app/(payload)/',
    ],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // App Router : il n'y a pas de dossier pages/.
      '@next/next/no-html-link-for-pages': 'off',
      // Un Worker s'écrit « export default { fetch } ».
      'import/no-anonymous-default-export': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Les pages publiques arrivent sans React dans le navigateur : voir docs/architecture.md, décision 3.
    files: ['src/app/(site)/**', 'src/site/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExpressionStatement[directive="use client"]',
          message:
            'Un composant client ne fonctionne pas sur les pages publiques : utiliser du HTML natif ou src/navigateur/ (docs/architecture.md, décision 3).',
        },
      ],
    },
  },
  {
    // Ces scripts tournent sans Next.js : changer de page, c'est changer d'adresse.
    files: ['src/navigateur/**'],
    rules: { '@next/next/no-location-assign-relative-destination': 'off' },
  },
  {
    // Lighthouse CI ne lit sa configuration qu'en CommonJS.
    files: ['lighthouserc.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  prettier,
]

export default reglages
