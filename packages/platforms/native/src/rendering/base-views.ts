import type { Context, ElementType } from 'react'
import * as native from 'react-native'

// CommonJS hosts can expose their primitives on the default export.
const getDefault = () => (native as any).default

export function getBaseViews(): {
  View: ElementType
  Text: ElementType
  TextAncestor: Context<boolean> | undefined
  NativeText: ElementType | undefined
  StyleSheet: object
  Pressable: ElementType
  isRTL: boolean
  getPixelRatio: () => number
} {
  return {
    View: native.View || getDefault()?.View,
    Text: native.Text || getDefault()?.Text,
    TextAncestor: (native as any).unstable_TextAncestorContext,
    NativeText: (native as any).unstable_NativeText,
    StyleSheet: native.StyleSheet || getDefault()?.StyleSheet,
    Pressable: native.Pressable || getDefault()?.Pressable,
    isRTL: (native.I18nManager || getDefault()?.I18nManager)?.isRTL,
    getPixelRatio: (native.PixelRatio || getDefault()?.PixelRatio)?.get,
  }
}
