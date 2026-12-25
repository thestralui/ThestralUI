import { useState } from 'react'
import {
  Platform,
  ScrollView,
  Text,
  type TextLayoutEvent,
  type TextProps,
  View,
} from 'react-native'
import { Button } from 'thestralui'
import { measureTitle } from './measureTitle'

type Box = { width: number; height: number }

function MeasuredTitle({
  name,
  title,
  width,
  uppercase,
  androidSpaceWidth,
}: {
  name: string
  title: string
  width?: number
  uppercase?: boolean
  androidSpaceWidth: number
}) {
  const [frame, setFrame] = useState<Box>()
  const [lines, setLines] = useState<TextLayoutEvent['nativeEvent']['lines']>([])
  const textProps: Pick<TextProps, 'testID' | 'onLayout' | 'onTextLayout'> = {
    testID: name + '-title',
    onLayout: ({ nativeEvent }) => setFrame(nativeEvent.layout),
    onTextLayout: ({ nativeEvent }) => setLines(nativeEvent.lines),
  }
  const ink = lines.length ? measureTitle(lines, androidSpaceWidth) : undefined
  const measured = frame && ink && ink.right > 0 && ink.height > 0
  const expected = (uppercase ? title.toUpperCase() : title).replace(/\s/g, '')
  const result = measured
    ? ink.right <= frame.width + 1 &&
      ink.height <= frame.height + 1 &&
      ink.left >= -1 &&
      ink.rendered === expected
      ? 'fits'
      : JSON.stringify({ frame, ink })
    : 'measuring'
  return (
    <View style={{ width }}>
      <Text testID={name} allowFontScaling={false}>
        {result}
      </Text>
      <Button textProps={textProps} textTransform={uppercase ? 'uppercase' : undefined}>
        {title}
      </Button>
    </View>
  )
}

export function NarrowControlLabels() {
  const [androidSpaceWidth, setAndroidSpaceWidth] = useState(0)
  const measureSpace: Pick<TextProps, 'onTextLayout'> = {
    onTextLayout: ({ nativeEvent }) =>
      setAndroidSpaceWidth(nativeEvent.lines[0]?.width ?? 0),
  }
  return (
    <ScrollView>
      {Platform.OS === 'android' && (
        <View
          aria-hidden
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, opacity: 0 }}
        >
          <Button.Text {...measureSpace}> </Button.Text>
        </View>
      )}
      <MeasuredTitle
        androidSpaceWidth={androidSpaceWidth}
        name="transform"
        title="Save"
        uppercase
      />
      <MeasuredTitle
        androidSpaceWidth={androidSpaceWidth}
        name="hindi"
        title="टीम के सभी सदस्यों के लिए सूचनाओं की सेटिंग में किए गए बदलाव सहेजें"
      />
      <MeasuredTitle
        androidSpaceWidth={androidSpaceWidth}
        name="arabic"
        title="احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق"
        width={80}
      />
    </ScrollView>
  )
}
