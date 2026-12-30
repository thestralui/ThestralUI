import { thestraluiWebpackPlugins } from 'thestralui-loader'

// one project, two qualifications: `pageExtensions` selects the island page or
// the island-free page, and each writes to its own distDir so neither build
// decides what the other's assertions read
const withIslands = process.env.THESTRALUI_ZERO_ISLANDS !== '0'

export default {
  reactStrictMode: false,
  distDir: withIslands ? '.next' : '.next-base',
  pageExtensions: [withIslands ? 'zero.tsx' : 'base.tsx'],
  typescript: { ignoreBuildErrors: true },
  webpack(config, { isServer, dev, webpack }) {
    config.plugins.push(...thestraluiWebpackPlugins({ isServer, dev, webpack }))
    return config
  },
}
