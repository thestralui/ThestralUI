import {
  Configuration,
  Text,
  getConfig,
  getVariableValue,
  styled,
  type AnimationDriver,
} from 'thestralui/styling'
import { useState } from 'react'
import {
  PixelRatio,
  Pressable,
  ScrollView,
  Text as Label,
  TextInput,
  View,
  type TextProps,
} from 'react-native'
import { animationsNative, animationsReanimated } from '../thestralui.config'

const Field = styled(TextInput, {}, { isInput: true })
const twoLines = 'I\nI'
const row = { flexDirection: 'row', alignItems: 'flex-start' } as const
const samples = [
  ['ratio', 1.5, 30],
  ['pixels', '24px', 24],
  ['font', 'base', 24],
  ['large', 24, 480],
] as const
const scales = [
  ['', {}],
  ['-fixed', { allowFontScaling: false, maxFontSizeMultiplier: 1.2 }],
  ['-capped', { allowFontScaling: true, maxFontSizeMultiplier: 1.2 }],
] as const

function AnimatedSample({ driver, name }: { driver: AnimationDriver; name: string }) {
  const [large, enlarge] = useState(false)
  const [frames, measure] = useState<number[]>([])
  const [target, setTarget] = useState(0)
  const prefix = `native-leading-${name}`
  const fontFamily = getVariableValue(getConfig().fontsParsed.body.family)
  let state = 'measuring'
  if (target > 0 && frames.length) {
    state = large && frames.at(-1) === target ? 'finished' : 'ready'
  }
  return (
    <Configuration animationDriver={driver}>
      <Pressable testID={`${prefix}-animate`} onPress={() => enlarge(true)}>
        <Label>{name}</Label>
      </Pressable>
      <Label testID={`${prefix}-animation-state`}>{state}</Label>
      <Label
        testID={`${prefix}-animation`}
        numberOfLines={1}
        allowFontScaling={false}
        style={{ fontSize: 8 }}
      >
        {JSON.stringify({ frames, target })}
      </Label>
      <View style={row}>
        <Text
          allowFontScaling={false}
          fontFamily="body"
          lineHeight={1.5}
          fontSize={large ? 40 : 20}
          transition="fontSize 1000ms linear"
          onLayout={({ nativeEvent }) => {
            const height = nativeEvent.layout.height
            measure((seen) => (seen.at(-1) === height ? seen : [...seen, height]))
          }}
        >
          <Text lineHeight={2} allowFontScaling={false}>
            {twoLines}
          </Text>
        </Text>
        <Label
          allowFontScaling={false}
          style={{ fontFamily, fontSize: 40, lineHeight: 60 }}
          onLayout={(e) => setTarget(e.nativeEvent.layout.height)}
        >
          <Label allowFontScaling={false} style={{ lineHeight: 80 }}>
            {twoLines}
          </Label>
        </Label>
      </View>
    </Configuration>
  )
}

export function StyleCompatCase() {
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  const fontFamily = getVariableValue(getConfig().fontsParsed.body.family)
  function add(key: string, value: number) {
    setMetrics((values) => (values[key] === value ? values : { ...values, [key]: value }))
  }
  function observe(
    key: string,
    width = false
  ): Pick<TextProps, 'onLayout' | 'onTextLayout'> {
    return {
      onLayout: (event) => add(key, event.nativeEvent.layout.height),
      onTextLayout: width
        ? (event) => add(`${key}-width`, event.nativeEvent.lines[0].width)
        : undefined,
    }
  }
  return (
    <View style={{ flex: 1, paddingTop: 60 }}>
      <Label testID="native-leading-state">
        {Object.keys(metrics).length === 34 ? 'ready' : 'measuring'}
      </Label>
      <Label testID="native-leading-font-scale">{PixelRatio.getFontScale()}</Label>
      <Label
        testID="native-leading-measurements"
        allowFontScaling={false}
        numberOfLines={1}
        style={{ fontSize: 8 }}
      >
        {JSON.stringify(metrics)}
      </Label>
      <ScrollView>
        <AnimatedSample name="native" driver={animationsNative!} />
        <AnimatedSample name="reanimated" driver={animationsReanimated} />
        {samples.map(([kind, leading, pixels]) =>
          scales.map(([suffix, scaling]) => {
            const key = kind + suffix
            return (
              <View key={key} style={row}>
                <Text
                  fontFamily="body"
                  fontSize={20}
                  lineHeight={leading}
                  {...scaling}
                  {...observe(key, kind === 'ratio')}
                >
                  {twoLines}
                </Text>
                <Label
                  style={{ fontFamily, fontSize: 20, lineHeight: pixels }}
                  {...scaling}
                  {...observe(key + '-raw', kind === 'ratio')}
                >
                  {twoLines}
                </Label>
              </View>
            )
          })
        )}
        <View style={row}>
          <Field
            editable={false}
            multiline
            value={twoLines}
            padding={0}
            fontSize={20}
            lineHeight={1.5}
            onContentSizeChange={({ nativeEvent }) =>
              add('input', nativeEvent.contentSize.height)
            }
          />
          <TextInput
            editable={false}
            multiline
            value={twoLines}
            style={{ padding: 0, fontSize: 20, lineHeight: 30 }}
            onContentSizeChange={({ nativeEvent }) =>
              add('input-raw', nativeEvent.contentSize.height)
            }
          />
        </View>
        <View style={row}>
          <Text fontSize={20} lineHeight={1.5} {...observe('nested')}>
            <Text fontSize={10}>{twoLines}</Text>
          </Text>
          <Label style={{ fontSize: 20, lineHeight: 30 }} {...observe('nested-raw')}>
            <Label style={{ fontSize: 10, lineHeight: 15 }}>{twoLines}</Label>
          </Label>
        </View>
      </ScrollView>
    </View>
  )
}
