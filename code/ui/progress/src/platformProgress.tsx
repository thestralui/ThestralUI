// Browsers always use the composable progress frame.
type Native = typeof import('./platformProgress.native')

export const renderSystemProgress: Native['renderSystemProgress'] = () => null
