const AC =
  'M343 12H473L795 755H553L407 372 263 755H20ZM550 133A368 368 0 0 1 1124 176L967 283A173 190 0 0 0 648 361ZM727 543A173 190 0 0 0 967 483L1124 590A368 368 0 0 1 817 751Z'

/** Les lettres AC du logo, redessinées en vectoriel. Elles prennent la couleur du texte. */
export const Monogramme = ({ largeur, className }: { largeur?: number; className?: string }) => (
  <svg
    role="img"
    aria-label="AC GYM"
    viewBox="20 12 1104 743"
    width={largeur}
    className={className}
    fill="currentColor"
  >
    <path d={AC} />
  </svg>
)
