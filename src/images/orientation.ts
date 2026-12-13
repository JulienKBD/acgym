const JPEG = 0xffd8
const SEGMENT_EXIF = 0xffe1
const DEBUT_DE_L_IMAGE = 0xffda
const ORIENTATION = 0x0112

/**
 * Un téléphone tenu en portrait enregistre souvent une photo couchée, avec la consigne « à tourner »
 * dans ses informations EXIF. Cloudflare applique cette consigne : la photo affichée n'a donc pas les
 * dimensions annoncées par le fichier. Renvoie `true` quand largeur et hauteur sont à échanger.
 */
export function estCouchee(photo: Buffer): boolean {
  try {
    if (photo.readUInt16BE(0) !== JPEG) return false
    let position = 2
    for (;;) {
      const marqueur = photo.readUInt16BE(position)
      const longueur = photo.readUInt16BE(position + 2)
      if (marqueur === DEBUT_DE_L_IMAGE || marqueur < 0xff00) return false
      const contenu = photo.subarray(position + 4, position + 2 + longueur)
      if (marqueur === SEGMENT_EXIF && contenu.toString('latin1', 0, 4) === 'Exif') {
        return lireOrientation(contenu.subarray(6)) >= 5
      }
      position += 2 + longueur
    }
  } catch {
    // Fichier plus court que ce qu'il annonce : on garde ses dimensions telles quelles.
    return false
  }
}

function lireOrientation(tiff: Buffer): number {
  const petitBoutiste = tiff.toString('latin1', 0, 2) === 'II'
  const lire16 = (a: number) => (petitBoutiste ? tiff.readUInt16LE(a) : tiff.readUInt16BE(a))
  const lire32 = (a: number) => (petitBoutiste ? tiff.readUInt32LE(a) : tiff.readUInt32BE(a))

  const table = lire32(4)
  for (let i = 0; i < lire16(table); i++) {
    const entree = table + 2 + i * 12
    if (lire16(entree) === ORIENTATION) return lire16(entree + 8)
  }
  return 1
}
