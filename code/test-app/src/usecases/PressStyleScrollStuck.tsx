import { useState } from 'react'
import { ScrollView } from '../components/fixtureHosts'
import { Text, View, XStack, YStack, styled } from 'thestralui'

const topics = [
  'General',
  'Bellator',
  'Boxing',
  'Techniques',
  'Fighters',
  'Feedback',
  'News',
  'MMA',
  'Wrestling',
  'Muay Thai',
]

const Topic = styled(View, {
  height: 36,
  paddingHorizontal: 12,
  justifyContent: 'center',
  backgroundColor: 'gray-800 press:#ff0000',
})
const Underlay = styled(View, {
  position: 'absolute',
  inset: 0,
  borderRadius: 16,
  borderWidth: 1.5,
  borderColor: 'transparent',
  zIndex: -1,
})

type Phase = 'in' | 'out' | 'press'

export function PressStyleScrollStuck() {
  const [activity, setActivity] = useState({
    totals: {} as Record<string, number>,
    history: [] as string[],
  })
  function record(topic: string, phase: Phase) {
    const key = `${phase} ${topic}`
    setActivity(({ totals, history }) => ({
      totals: { ...totals, [key]: (totals[key] ?? 0) + 1 },
      history: [key, ...history].slice(0, 20),
    }))
  }
  return (
    <YStack testID="press-scroll-stuck-root" gap="2" padding="2">
      <Text>
        Hold a topic and drag sideways to transfer the press to the scroll view.
      </Text>
      <ScrollView horizontal testID="pill-scroll" contentContainerStyle={{ gap: 8 }}>
        {topics.map((topic) => (
          <Topic
            key={topic}
            testID={`pill-${topic}`}
            onPressIn={() => record(topic, 'in')}
            onPressOut={() => record(topic, 'out')}
            onPress={() => record(topic, 'press')}
          >
            <Underlay testID={`pill-backdrop-${topic}`} />
            <Text color="white">{topic}</Text>
          </Topic>
        ))}
      </ScrollView>
      <XStack gap="2" flexWrap="wrap">
        {topics.map((topic) => (
          <YStack key={topic}>
            <Text testID={`pill-count-${topic}`}>
              {topic}: {activity.totals[`in ${topic}`] ?? 0}
            </Text>
            <Text testID={`pill-out-count-${topic}`}>
              {topic} out: {activity.totals[`out ${topic}`] ?? 0}
            </Text>
          </YStack>
        ))}
      </XStack>
      <Text testID="press-log">{activity.history.join('\n')}</Text>
    </YStack>
  )
}
