import { Clipboard } from 'react-native'

export async function copySelection(text: string) {
  Clipboard.setString(text)
}
