import { createRequire } from 'node:module'

// Load the webpack adapter through the same module system as its loaders.
const require = createRequire(import.meta.url)
const { thestraluiWebpackPlugins } = require('thestralui-loader')

Error.stackTraceLimit = Infinity

process.env.IGNORE_TS_CONFIG_PATHS = 'true'
if (process.env.NODE_ENV === 'development') {
  process.env.NEXT_PUBLIC_STUDIO_IS_LOCAL ??= 'true'
  process.env.NEXT_PUBLIC_IS_THESTRALUI_DEV ??= '1'
}
// process.env.THESTRALUI_ENABLE_DYNAMIC_LOAD = '1'

const plugins = [
  (config) => {
    return {
      ...config,
      webpack(webpackConfig, options) {
        const { isServer, dev, webpack } = options
        webpackConfig.plugins.push(
          ...thestraluiWebpackPlugins(
            { isServer, dev, webpack },
            { useThestralUISVG: true }
          )
        )
        webpackConfig.resolve.alias ??= {}
        webpackConfig.resolve.alias['@react-native/assets-registry/registry$'] =
          'react-native-web/dist/modules/AssetRegistry'

        if (process.env.PROFILE) {
          webpackConfig.resolve.alias['react-dom'] =
            require.resolve('react-dom/profiling')
          webpackConfig.optimization.minimize = false
        }

        if (process.env.ANALYZE === 'true') {
          const { StatsWriterPlugin } = require('webpack-stats-plugin')
          webpackConfig.plugins.push(
            new StatsWriterPlugin({
              // filename: 'stats.json',
              // stats: {
              //   all: false,
              // },
            })
          )
        }

        if (typeof config.webpack === 'function') {
          return config.webpack(webpackConfig, options)
        }

        return webpackConfig
      },
    }
  },
  (config) => {
    // for github pages
    if (process.env.IS_THESTRALUI_PROD) {
      config.assetPrefix = 'https://github.com/roopism/thestralUI'
    } else if (process.env.ON_GITHUB_PAGES) {
      config.basePath = '/thestralui'
      config.assetPrefix = '/thestralui/'
    }
    return config
  },
]

export default (_name, { defaultConfig: _defaultConfig }) => {
  /** @type {import('next').NextConfig} */
  let config = {
    agentRules: false,
    productionBrowserSourceMaps: process.env.ANALYZE === 'true',
    // must set to false if using reanimated
    reactStrictMode: true,
    // async headers() {
    //   return [
    //     {
    //       source: "/api/:path*",
    //       headers: [
    // { key: "Access-Control-Allow-Origin", value: "*" },
    // { key: "Access-Control-Allow-Credentials", value: "true" },
    // { key: "Access-Control-Allow-Methods", value: "GET,DELETE,PATCH,POST,PUT" },
    // { key: "Access-Control-Allow-Headers", value: "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version" },
    //       ]
    //     }
    //   ]
    // },
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**/**',
        },
      ],
    },
    experimental: {
      esmExternals: true,
      scrollRestoration: true,
    },
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: true,
    },
    assetPrefix:
      process.env.VERCEL_GIT_COMMIT_REF === 'master'
        ? 'https://github.com/roopism/thestralUI'
        : undefined,

    // Next.js config
    async redirects() {
      return [
        {
          source: '/account/subscriptions',
          destination: '/account/items',
          permanent: false,
        },
        {
          source: '/docs',
          destination: '/docs/intro/introduction',
          permanent: true,
        },
        {
          source: '/vite',
          destination: 'https://vxrn.dev',
          permanent: true,
        },
        {
          source: '/docs/components/:slug/:version',
          destination: '/ui/:slug/:version',
          permanent: true,
        },
        {
          source: '/docs/components/:slug',
          destination: '/ui/:slug',
          permanent: true,
        },
      ]
    },
  }

  for (const plugin of plugins) {
    config = {
      ...config,
      ...plugin(config),
    }
  }

  return config
}
