import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const reglages: NextConfig = {
  poweredByHeader: false,
  // Sinon `next dev` écrit un AGENTS.md à la racine du dépôt.
  agentRules: false,
  // Ces paquets ont une version propre à Workers, qu'OpenNext choisit lui-même.
  serverExternalPackages: ['jose', 'pg-cloudflare'],
  webpack: (webpack) => {
    webpack.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpack
  },
}

export default withPayload(reglages, { devBundleServerPackages: false })
