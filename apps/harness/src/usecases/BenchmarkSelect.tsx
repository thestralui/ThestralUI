import { useState } from 'react'
import { Button, ListItem, YStack } from 'thestralui'
import { TimedRender } from '../components/TimedRender'

const records = Array.from({ length: 100 }, (_, index) => index + 1)

export function BenchmarkSelect() {
  const [run, setRun] = useState(0)
  return (
    <YStack>
      <Button onPress={() => setRun(run + 1)}>Go</Button>
      <TimedRender key={run}>
        <YStack role="list">
          {records.map((record) => (
            <ListItem
              key={record}
              title={`Row ${record}`}
              subTitle="Mount timing sample"
            />
          ))}
        </YStack>
      </TimedRender>
    </YStack>
  )
}
