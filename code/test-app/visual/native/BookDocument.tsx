// Shared by the native examples and the independent platform apps. Keep this
// document free of navigation, sheet and UI library imports.
import type { ReactNode } from 'react'
import {
  PixelRatio,
  Platform,
  ScrollView,
  Text,
  View,
  useColorScheme,
} from 'react-native'

// These are the book covers and text of the sample document, independent
// of the system colors and typography used by the surrounding controls.
export function useDocumentColors() {
  const dark = useColorScheme() === 'dark'
  if (Platform.OS === 'android')
    return {
      background: dark ? '#141218' : '#fef7ff',
      text: dark ? '#cac4d0' : '#49454f',
      border: dark ? '#49454f' : '#cac4d0',
      books: dark
        ? ['#d0bcff', '#efb8c8', '#ccc2dc', '#4f378b']
        : ['#6750a4', '#7d5260', '#625b71', '#eaddff'],
    }
  return {
    background: dark ? '#1c398e' : '#dbeafe',
    text: dark ? '#bedbff' : '#1447e6',
    border: dark ? '#1447e6' : '#8ec5ff',
    books: ['#5381cc', '#e18a55', '#729e8c', '#9889c8'],
  }
}

export const books = [
  'Design',
  'Travel',
  'Architecture',
  'History',
  'Photography',
  'Music',
  'Art',
  'Fiction',
  'Science',
  'Poetry',
  'Nature',
  'Technology',
]

export const readingTitles = [
  'The design of books',
  'A field guide to maps',
  'The art of letters',
]

type DocumentProps = { testID?: string; children?: ReactNode }

export function LibraryDocument({
  testID,
  transparent,
  children,
}: DocumentProps & { transparent?: boolean }) {
  const colors = useDocumentColors()
  return (
    <ScrollView
      style={{
        flex: 1,
        backgroundColor: transparent ? 'transparent' : colors.background,
      }}
      contentContainerStyle={{ padding: 24 }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      testID={testID}
    >
      {children ??
        books.map((title, index) => (
          <View
            key={title}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 18,
              paddingVertical: 16,
              borderBottomWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View
              style={{
                width: 32,
                height: 42,
                borderRadius: 5,
                backgroundColor: colors.books[index % colors.books.length],
              }}
            />
            <Text style={{ fontSize: 17, color: colors.text }}>{title}</Text>
          </View>
        ))}
    </ScrollView>
  )
}

export function ReadingList({ testID, children }: DocumentProps) {
  const { text } = useDocumentColors()
  const dp = PixelRatio.roundToNearestPixel
  return (
    <View
      style={
        Platform.OS === 'android'
          ? { padding: dp(28), gap: dp(20) }
          : { padding: 28, paddingTop: 46, gap: 20 }
      }
      testID={testID}
    >
      {children ?? (
        <>
          <Text style={{ color: text, fontSize: 24, fontWeight: '600' }}>
            Reading list
          </Text>
          {readingTitles.map((title) => (
            <Text key={title} style={{ color: text, fontSize: 17 }}>
              {title}
            </Text>
          ))}
        </>
      )}
    </View>
  )
}
