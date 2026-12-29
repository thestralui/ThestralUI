process.env.THESTRALUI_TARGET = 'native'
import { beforeAll } from 'vitest'
import { defaultConfig as v6 } from '@thestralui/config/v6'
import { createThestralUI } from '@thestralui/web'
import { runParityGate } from './parityShared'

beforeAll(() => {
  createThestralUI(v6 as any)
})

runParityGate('native')
