import { createRequire } from 'node:module'
import proxy from './index.mjs'

const require = createRequire(import.meta.url)
const { Pressable, Keyboard, BackHandler } = require('./index.js')
const usePressability = (...args) => require('./pressability.js')(...args)
proxy.usePressability = usePressability
proxy.Pressable = Pressable

export * from './index.mjs'
export { Pressable, Keyboard, BackHandler, usePressability }
export default proxy
