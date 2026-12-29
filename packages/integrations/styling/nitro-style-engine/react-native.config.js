// Without the optional peer, skip native autolinking. The registry then
// reports isAvailable() === false and the React theme path stays active.
function hasNitro() {
  try {
    require.resolve('react-native-nitro-modules/package.json', { paths: [__dirname] })
    return true
  } catch {
    return false
  }
}

module.exports = {
  dependency: { platforms: hasNitro() ? {} : { ios: null, android: null } },
}
