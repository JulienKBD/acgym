const TRACE =
  'M343 12H473L795 755H553L407 372 263 755H20ZM550 133A368 368 0 0 1 1124 176L967 283A173 190 0 0 0 648 361ZM727 543A173 190 0 0 0 967 483L1124 590A368 368 0 0 1 817 751Z'

const Monogramme = ({ largeur }: { largeur: number }) => (
  <svg role="img" aria-label="AC GYM" viewBox="20 12 1104 743" width={largeur} fill="currentColor">
    <path d={TRACE} />
  </svg>
)

/** Page de connexion. */
export const Logo = () => <Monogramme largeur={140} />

/** En haut de chaque écran, à gauche. Payload lui réserve 18 pixels. */
export const Icone = () => <Monogramme largeur={18} />
