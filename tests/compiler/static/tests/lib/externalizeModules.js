export const externalizeModules = ({ context, request }, callback) => {
  // The test renderer and its CommonJS bundle must use the same React modules.
  if (/^react(?:-dom)?(?:\/|$)/.test(request)) {
    return callback(undefined, request, 'commonjs')
  }
  if (context.includes('node_modules')) {
    if (context.includes('react-native/')) {
      return callback()
    }
    if (context.includes('react-native-reanimated')) {
      return callback(undefined, 'react-native-reanimated')
    }
  }
  callback()
}
