/** Alias défini dans wrangler.jsonc : le Worker construit par OpenNext, ou un faux dans les tests. */
declare module 'moteur-next' {
  const moteur: import('./requete').Moteur
  export default moteur
}
