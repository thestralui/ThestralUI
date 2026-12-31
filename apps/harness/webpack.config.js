const path = require('path')
const webpack = require('webpack')
const { EsbuildPlugin } = require('esbuild-loader')
const ReactRefreshWebpackPlugin = require('@pmmmwh/react-refresh-webpack-plugin')
const HtmlWebpackPlugin = require('html-webpack-plugin')
const { ThestralUIPlugin } = require('thestralui-loader')

const NODE_ENV = process.env.NODE_ENV || 'development'
const isProduction = NODE_ENV === 'production'
// Browser CI opens a fresh page for each case and never edits the running application.
const liveReload = !process.env.CI && process.env.TEST_APP_LIVE_EDITING !== '0'
const nativeCrossPlatformWeb = process.env.NATIVE_CROSS_PLATFORM_LANE === 'web'
const compactNativeCrossPlatform = nativeCrossPlatformWeb && isProduction

const boolVals = {
  true: true,
  false: false,
}
const disableExtraction =
  boolVals[process.env.DISABLE_EXTRACTION] ?? process.env.NODE_ENV === 'development'

/** @type { import('webpack').Configuration } */
module.exports = {
  context: __dirname,
  stats: 'normal', // 'detailed'
  mode: NODE_ENV,
  entry: ['./src/index.tsx'],
  devtool: compactNativeCrossPlatform ? false : 'cheap-module-source-map',
  optimization: {
    concatenateModules: false,
    minimize: compactNativeCrossPlatform,
    ...(compactNativeCrossPlatform && {
      minimizer: [new EsbuildPlugin({ target: 'es2020', keepNames: true })],
    }),
  },
  resolve: {
    // workspace packages rebuild their dist while the dev server runs; the
    // default resolver cache pins a failed resolution from mid-rebuild until
    // restart, so trade a little resolve speed for correctness
    unsafeCache: false,
    mainFields: ['module:jsx', 'browser', 'module', 'main'],
    extensions: require('./web-extensions.cjs'),
    alias: {
      ...(nativeCrossPlatformWeb && {
        './usecases/index.web$': path.resolve(
          __dirname,
          'src/usecases/nativeCrossPlatformRegistry.web.ts'
        ),
      }),
      'react/jsx-runtime': require.resolve('react/jsx-runtime'),
      'react/jsx-dev-runtime': require.resolve('react/jsx-dev-runtime'),
      'react/compiler-runtime': require.resolve('react/compiler-runtime'),
      react: require.resolve('react'),
      'react-dom/client': require.resolve('react-dom/client'),
      'react-dom/server': require.resolve('react-dom/server.browser'),
      'react-dom': require.resolve('react-dom'),
      'react-native$': 'react-native-web',
      // dedupe react-native-web - workspace setup creates multiple copies
      // (harness/node_modules + thestralui/node_modules + root) which each
      // initialize the responder system with their own state, breaking
      // PanResponder when a different instance owns the document listeners.
      'react-native-web': path.resolve(__dirname, '../../node_modules/react-native-web'),
      'react-native-svg': '@thestralui/react-native-svg',
    },
  },
  // workspace package rebuilds delete and rewrite their dist while the dev
  // server watches; compiling mid-rebuild caches a failed resolution. debounce
  // long enough that a package rebuild finishes before webpack recompiles.
  watchOptions: {
    aggregateTimeout: 1500,
  },
  devServer: {
    client: liveReload && {
      overlay: false,
      logging: 'error',
    },
    hot: liveReload,
    liveReload,
    static: [
      {
        directory: path.join(__dirname, 'public'),
      },
      {
        directory: path.join(__dirname, '../../packages/content/fonts/inter/files'),
        publicPath: '/fonts',
      },
    ],
    compress: true,
    port: process.env.PORT || 7979,
  },
  ignoreWarnings: [
    // suppress react-native-worklets critical dependency warning
    /Critical dependency: require function is used in a way/,
    // suppress expo-modules-core tsconfig warnings
    /expo-modules-core.*expo-module-scripts\/tsconfig\.base/,
    // suppress all esbuild-loader tsconfig warnings
    /esbuild-loader.*Error parsing tsconfig\.json/,
  ],
  module: {
    rules: [
      // Process react-native-reanimated and @thestralui/reanimated with Babel plugin
      // The reanimated babel plugin transforms 'worklet' directives for web
      {
        test: /\.(js|ts)x?$/,
        include: [
          /node_modules\/(react-native-reanimated|react-native-worklets)/,
          /packages\/integrations\/motion\/reanimated/,
        ],
        resolve: {
          fullySpecified: false,
        },
        use: {
          loader: 'babel-loader',
          options: {
            configFile: true,
          },
        },
      },
      {
        test: /\.js$/,
        include: /node_modules\/react-native-web/,
        resolve: {
          fullySpecified: false,
        },
      },
      {
        oneOf: [
          {
            test: /\.(ts|js)x?$/,
            use: [
              {
                loader: 'esbuild-loader',
                options: {
                  target: 'es2020',
                  loader: 'tsx',
                  jsx: 'automatic',
                  minify: false,
                },
              },
            ],
          },

          {
            test: /\.css$/,
            use: ['style-loader', 'css-loader'],
          },

          {
            test: /\.(gif|jpe?g|png|svg|ttf|otf|woff2?|bmp|webp|png|jpg|gif|woff|woff2)$/i,
            use: [
              {
                loader: 'url-loader',
                options: {
                  limit: 8192,
                },
              },
            ],
            type: 'javascript/auto',
          },
        ],
      },
    ],
  },
  plugins: [
    new ThestralUIPlugin({
      config: './src/thestralui.config.ts',
      components: ['thestralui'],
      importsWhitelist: ['constants.js'],
      disableExtraction,
    }),
    !isProduction && liveReload && new ReactRefreshWebpackPlugin(),
    new webpack.DefinePlugin({
      __DEV__: NODE_ENV === 'development' ? 'true' : 'false',
      process: {
        env: {
          NODE_ENV: JSON.stringify(NODE_ENV),
          __DEV__: NODE_ENV === 'development' ? 'true' : 'false',
          DEBUG: JSON.stringify(process.env.DEBUG || '0'),
        },
      },
    }),
    new HtmlWebpackPlugin({
      template: `./index.html`,
    }),
  ].filter(Boolean),
}
