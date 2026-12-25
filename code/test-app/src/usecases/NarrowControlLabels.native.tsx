import { useState } from 'react'
import { Platform, ScrollView, Text, type TextProps, View } from 'react-native'
import { Button } from 'thestralui'

type Box = { width: number; height: number }

function MeasuredTitle({
  name,
  title,
  width,
  uppercase,
}: {
  name: string
  title: string
  width?: number
  uppercase?: boolean
}) {
  const [frame, setFrame] = useState<Box>()
  const [ink, setInk] = useState<Box & { left: number; rendered: string }>()
  const textProps: Pick<TextProps, 'testID' | 'onLayout' | 'onTextLayout'> = {
    testID: name + '-title',
    onLayout: ({ nativeEvent }) => setFrame(nativeEvent.layout),
    onTextLayout: ({ nativeEvent: { lines } }) => {
      if (!lines.length) return
      // Android includes trailing wrap spaces in getLineWidth(). For these
      // centered lines x is the visible bearing, which excludes that space.
      const left = Math.min(...lines.map((line) => line.x))
      const width = Math.max(
        ...lines.map((line) =>
          Platform.OS === 'android' && /\s$/.test(line.text) ? 0 : line.x + line.width
        )
      )
      const rendered = lines
        .map((line) => line.text)
        .join('')
        .replace(/\s/g, '')
      const height = Math.max(...lines.map((line) => line.y + line.height))
      setInk((previous) =>
        previous?.width === width &&
        previous.height === height &&
        previous.left === left &&
        previous.rendered === rendered
          ? previous
          : { width, height, left, rendered }
      )
    },
  }
  const measured = frame && ink && ink.width > 0 && ink.height > 0
  const expected = (uppercase ? title.toUpperCase() : title).replace(/\s/g, '')
  const result = measured
    ? ink.width <= frame.width + 1 &&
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
  return (
    <ScrollView>
      <MeasuredTitle name="transform" title="Save" uppercase />
      <MeasuredTitle
        name="hindi"
        title="टीम के सभी सदस्यों के लिए सूचनाओं की सेटिंग में किए गए बदलाव सहेजें"
      />
      <MeasuredTitle
        name="arabic"
        title="احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق"
        width={80}
      />
    </ScrollView>
  )
}
