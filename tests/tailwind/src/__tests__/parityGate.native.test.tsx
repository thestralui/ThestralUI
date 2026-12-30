process.env.THESTRALUI_TARGET = 'native'
import { beforeAll } from 'vitest'
import { defaultConfig as v6 } from 'thestralui/presets/v6'
import { createThestralUI } from 'thestralui/styling'
import { runParityGate } from './parityShared'

beforeAll(() => {
  createThestralUI(v6 as any)
})

runParityGate('native')
