# video-player public props

## `thestralui/video-player:VideoPlayer`

| Property | Type |
| --- | --- |
| `aspectRatio?` | `number \| undefined` |
| `defaultMuted?` | `boolean \| undefined` |
| `defaultPlaying?` | `boolean \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `engine?` | `ComponentType<EngineProps> \| undefined` |
| `locale?` | `string \| undefined` |
| `muted?` | `boolean \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onEnded?` | `(() => void) \| undefined` |
| `onError?` | `((error: PlayerError) => void) \| undefined` |
| `onMutedChange?` | `((muted: boolean) => void) \| undefined` |
| `onPlayingChange?` | `((playing: boolean) => void) \| undefined` |
| `onProgress?` | `((seconds: number, duration: number \| null) => void) \| undefined` |
| `playing?` | `boolean \| undefined` |
| `poster?` | `string \| undefined` |
| `ref?` | `Ref<PlayerHandle> \| undefined` |
| `startAt?` | `number \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `transcript?` | `ReactNode` |
| `label` | `string` |
| `source` | `string \| null` |
