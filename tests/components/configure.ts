import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI } from 'thestralui/styling'

// These leaf fixtures mount the renderer directly, outside an app provider.
createThestralUI(
  getDefaultThestralUIConfig(
    process.env.THESTRALUI_TARGET === 'native' ? 'native' : 'web'
  )
)
