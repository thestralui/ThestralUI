import { isIos } from './webPlatform'

export const supportsDynamicColorIOS: boolean =
  isIos || process.env.THESTRALUI_DYNAMIC_COLOR_IOS === '1'
