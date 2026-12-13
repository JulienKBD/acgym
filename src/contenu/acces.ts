import type { Access, FieldAccess, PayloadRequest } from 'payload'

export type Role = 'admin' | 'gerant' | 'accueil'

const aPourRole =
  (...roles: Role[]) =>
  ({ user }: PayloadRequest) =>
    Boolean(user && roles.includes(user.role))

/** Toute personne connectée au back-office. */
export const equipe: Access = ({ req }) => aPourRole('admin', 'gerant', 'accueil')(req)

/** Ceux qui décident des prix et des promos. */
export const direction: Access = ({ req }) => aPourRole('admin', 'gerant')(req)

export const administrateur: Access = ({ req }) => aPourRole('admin')(req)

/** La même règle, pour un seul champ. */
export const champAdministrateur: FieldAccess = ({ req }) => aPourRole('admin')(req)

/** L'équipe voit aussi les brouillons. Les visiteurs ne voient que ce qui est publié. */
export const publie: Access = ({ req }) => (req.user ? true : { _status: { equals: 'published' } })

/** Retire du menu ce que la personne n'a pas le droit de modifier (`admin.hidden`). */
export const masqueSauf =
  (...roles: Role[]) =>
  ({ user }: { user: unknown }) =>
    !roles.includes((user as { role?: Role } | null)?.role as Role)
