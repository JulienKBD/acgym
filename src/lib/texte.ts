/** « S'entraîner à 4h » → « s-entrainer-a-4h » : lisible par Google, sans surprise dans une adresse. */
export const enAdresse = (texte: string) =>
  texte
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 80)
    .replace(/-+$/, '')
