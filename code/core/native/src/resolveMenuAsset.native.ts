import { Image } from 'react-native'

export function resolveMenuAsset(id: number): { uri: string } | undefined {
  return Image.resolveAssetSource(id)
}
