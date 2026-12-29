export const externalizeModules = ({ context, request }, callback) => {
  if (request === './cjs/react.development.js') {
    return callback(undefined, 'react')
  }
  if (request === './cjs/react-dom.development.js') {
    return callback(undefined, 'react-dom')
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
