// Use the installed renderer’s actual keyboard state and responder decisions.
// Only the native commands, keyboard observer and unused view bindings are fake.
const { transformSync } = require('@babel/core')
const { readFileSync } = require('node:fs')
const { dirname, join } = require('node:path')
const { compileFunction } = require('node:vm')

const rn = require('react-native')
const root = dirname(require.resolve('react-native/package.json'))
function load(path, bindings) {
  const filename = join(root, 'Libraries', path + '.js')
  const output = transformSync(readFileSync(filename, 'utf8'), {
    filename,
    babelrc: false,
    configFile: false,
    presets: [
      [require.resolve('@react-native/babel-preset'), { enableBabelRuntime: false }],
    ],
  })
  const mod = { exports: {} }
  const resolve = (id) => (id.startsWith('.') ? (bindings[id] ?? {}) : require(id))
  compileFunction(output.code, ['require', 'module', 'exports'], { filename })(
    resolve,
    mod,
    mod.exports
  )
  return mod.exports
}

const Commands = { blur: (host) => host.blur() }
const input = load('Components/TextInput/TextInputState', {
  '../../Utilities/Platform': { default: rn.Platform },
  '../../Components/TextInput/AndroidTextInputNativeComponent': { Commands },
  '../../Components/TextInput/RCTSingelineTextInputNativeComponent': { Commands },
})
const dismiss = load('Utilities/dismissKeyboard', {
  '../Components/TextInput/TextInputState': input,
})
const keyboard = load('Components/Keyboard/Keyboard', {
  '../../Utilities/Platform': rn.Platform,
  '../../Utilities/dismissKeyboard': dismiss,
  '../../EventEmitter/NativeEventEmitter': class {
    addListener() {}
  },
})
const { default: ScrollView } = load('Components/ScrollView/ScrollView', {
  '../../Utilities/Platform': rn.Platform,
  '../../Utilities/dismissKeyboard': dismiss,
  '../../StyleSheet/StyleSheet': rn.StyleSheet,
  '../../Animated/AnimatedImplementation': {
    Value: class {
      setOffset() {}
    },
  },
  '../Keyboard/Keyboard': keyboard,
  '../TextInput/TextInputState': input,
})

exports.TextInputState = input.default
exports.Keyboard = keyboard.default
exports.scrollResponder = (keyboardShouldPersistTaps) => {
  const frame = ScrollView({ keyboardShouldPersistTaps })
  const scroll = new frame.type(frame.props)
  scroll.scrollResponderKeyboardDidShow({ endCoordinates: { height: 300 } })
  return scroll
}
