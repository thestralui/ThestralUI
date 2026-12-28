/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['@starter/design', 'react-native-web'],
  turbopack: {
    resolveAlias: { 'react-native': 'react-native-web' },
  },
}

export default config
