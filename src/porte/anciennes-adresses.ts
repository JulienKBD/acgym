/** Les pages du site WordPress, relevées le 13 décembre 2026, et ce qui les remplace. */
const ANCIENNES: [RegExp, string][] = [
  [/^\/hello-world(?:\/|$)/, '/conseils'],
  [/^\/category(?:\/|$)/, '/conseils'],
  [/^\/(?:comments\/)?feed(?:\/|$)/, '/conseils'],
  [/^\/author(?:\/|$)/, '/'],
  [/^\/wp-sitemap[^/]*\.xml$/, '/sitemap.xml'],
]

export const nouvelleAdresse = (chemin: string) =>
  ANCIENNES.find(([ancienne]) => ancienne.test(chemin))?.[1]
