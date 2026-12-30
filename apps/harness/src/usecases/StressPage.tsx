import { timer } from '@thestralui/test-timer'
import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  H1,
  H2,
  Input,
  Label,
  Paragraph,
  Separator,
  SizableText,
  Switch,
  Theme,
  View,
  XStack,
  YStack,
  styled,
} from 'thestralui'

const profile =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('profile') === 'true'
    ? timer()
    : undefined
if (profile) {
  const time = profile.start()
  const realm = globalThis as Record<symbol, { version: number; profile?: typeof time }>
  const key = Symbol.for('thestralui.runtime')
  const runtime = (realm[key] ??= { version: 1 })
  if (runtime.version !== 1) throw new Error('Incompatible ThestralUI runtime')
  runtime.profile = time
}

const Section = styled(Card, {
  padding: '4',
  borderRadius: '4',
  borderWidth: 1,
  borderColor: 'border-color',
  backgroundColor: 'background',
  boxShadow: '0 2px 4px shadow-color',
  variants: {
    emphasis: {
      true: { backgroundColor: 'blue-100 dark:blue-950', borderColor: 'blue-300' },
    },
    density: {
      tight: { padding: '2' },
      normal: { padding: '4' },
      loose: { padding: '6' },
    },
  } as const,
})
const Flag = styled(View, {
  paddingHorizontal: '2',
  paddingVertical: '1',
  borderRadius: '10',
  variants: {
    state: {
      ready: { backgroundColor: 'green-200' },
      review: { backgroundColor: 'orange-200' },
      held: { backgroundColor: 'red-200' },
    },
  } as const,
})
const Indicator = styled(YStack, {
  flex: 1,
  backgroundColor: 'background-hover',
  borderRadius: '3',
  gap: '1',
  padding: '3',
})
const states = ['ready', 'review', 'held'] as const
const loads = Array.from({ length: 50 }, (_, n) => ({
  name: 'Inspection ' + (n + 1),
  station: 'Station ' + ((n % 4) + 1),
  state: states[n % 3],
}))
const counters = [
  ['Inspections', 50],
  ['Stations', 4],
  ['Review', 17],
  ['Held', 16],
] as const

function Schedule() {
  return (
    <Section density="normal">
      <H2>Inspection schedule</H2>
      {loads.map((load) => (
        <XStack
          key={load.name}
          gap="3"
          padding="3"
          alignItems="center"
          borderBottomWidth={1}
          borderBottomColor="border-color"
          backgroundColor="hover:background-hover"
        >
          <View width={40} height={40} backgroundColor="blue-200" borderRadius="10" />
          <YStack flex={1} gap="1">
            <SizableText fontWeight="600" size="4">
              {load.name}
            </SizableText>
            <Paragraph size="2" numberOfLines={1} color="color-8">
              {load.station}
            </Paragraph>
          </YStack>
          <Flag state={load.state}>
            <SizableText size="1" color="gray-900">
              {load.state}
            </SizableText>
          </Flag>
        </XStack>
      ))}
    </Section>
  )
}

export function StressPage() {
  const [started] = useState(() => performance.now())
  useEffect(() => {
    if (!profile) return
    const result = profile.profile()
    const measurement = performance.measure('stress-render', {
      start: started,
      end: performance.now(),
    })
    Object.assign(window, {
      __STRESS_READY__: true,
      __PERF_RESULT__: {
        renderMs: measurement.duration,
        breakdown: result.timings,
        runs: result.runs,
        timestamp: Date.now(),
      },
    })
  }, [started])
  return (
    <YStack maxWidth={900} width="100%" padding="4" gap="4">
      <H1>Inspection register</H1>
      <Paragraph size="4" color="color-8">
        Daily station reports
      </Paragraph>
      <XStack gap="2">
        {['All', ...states].map((state, i) => (
          <Button key={state} variant={i ? 'outlined' : undefined}>
            {state}
          </Button>
        ))}
      </XStack>
      <Separator />
      <XStack flexWrap="wrap" gap="3">
        {counters.map(([title, value]) => (
          <Indicator key={title}>
            <SizableText size="2" color="color-8">
              {title}
            </SizableText>
            <SizableText size="8" fontWeight="700">
              {value}
            </SizableText>
          </Indicator>
        ))}
      </XStack>
      <Separator />
      <XStack flexWrap="wrap" gap="4">
        <YStack flex={2} minWidth={400}>
          <Schedule />
        </YStack>
        <YStack flex={1} minWidth={280} gap="4">
          <Section emphasis density="loose">
            <H2>Station details</H2>
            {['Station', 'Supervisor', 'Zone', 'Shift'].map((field) => (
              <YStack gap="1" key={field}>
                <Label size="3" htmlFor={field}>
                  {field}
                </Label>
                <Input id={field} aria-label={field} size="sm" placeholder={field} />
              </YStack>
            ))}
            <XStack gap="2" alignItems="center">
              <Switch aria-label="Notify supervisor" size="lg">
                <Switch.Thumb />
              </Switch>
              <Paragraph>Notify supervisor</Paragraph>
            </XStack>
            <Button>Save details</Button>
          </Section>
          <Theme name="blue">
            <Section density="tight">
              <H2>Stations by zone</H2>
              <XStack gap="2" flexWrap="wrap">
                {Array.from({ length: 12 }, (_, i) => (
                  <Theme key={i} name={i % 2 ? 'level3' : 'level2'}>
                    <View
                      width={80}
                      height={60}
                      padding="2"
                      backgroundColor="background"
                      borderRadius="3"
                    >
                      <SizableText size="1" color="color">
                        Zone {i + 1}
                      </SizableText>
                    </View>
                  </Theme>
                ))}
              </XStack>
            </Section>
          </Theme>
        </YStack>
      </XStack>
      <Separator />
      <XStack gap="3">
        {['Shift', 'Area', 'Owner', 'Date', 'Status', 'Notes'].map((column) => (
          <SizableText key={column} size="2" color="color-8">
            {column}
          </SizableText>
        ))}
      </XStack>
    </YStack>
  )
}
