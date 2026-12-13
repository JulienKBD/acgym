// Rendue à la demande, puis gardée par le cache de Cloudflare (docs/architecture.md, décision 1).
export const dynamic = 'force-dynamic'

export default function Accueil() {
  return (
    <main className="contenu py-16">
      <h1 className="text-geant">AC GYM</h1>
      <p className="text-discret">Le nouveau site arrive.</p>
    </main>
  )
}
