// Browsers always use the composable progress frame.
type Native = typeof import('./platform-progress.native')

export const renderSystemProgress: Native['renderSystemProgress'] = () => null
