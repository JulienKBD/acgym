const TRACES = {
  telephone:
    'M6.6 3.5 9 8.2 7 10.3a13 13 0 0 0 6.7 6.7l2.1-2 4.7 2.4v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 1.6 5.7 2 2 0 0 1 3.6 3.5Z',
  lieu: 'M12 21.5c4.7-4.6 7-8.4 7-11.5a7 7 0 1 0-14 0c0 3.1 2.3 6.9 7 11.5ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  agenda: 'M4 6.5h16v13.5H4ZM4 10.5h16M8 3.5v4M16 3.5v4M8.5 15.2l2.4 2.3 4.6-4.6',
  menu: 'M4 8h16M4 16h16',
  fermer: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  lecture: 'M8 5.5v13l11-6.5Z',
  coche: 'M5 12.5l4.5 4.5L19 7.5',
} as const

type Props = { nom: keyof typeof TRACES; className?: string }

/** Toujours à côté d'un texte : les lecteurs d'écran les ignorent. */
export const Icone = ({ nom, className = 'size-6' }: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d={TRACES[nom]} />
  </svg>
)

/** Une étoile pleine, pour les notes. */
export const Etoile = ({ className = 'size-5' }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={className}>
    <path d="m10 1.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L10 14.8l-5.3 2.9 1.1-5.9L1.5 7.7l5.9-.8Z" />
  </svg>
)
