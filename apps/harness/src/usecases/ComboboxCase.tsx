import { useRef, useState } from 'react'
import { YStack } from 'thestralui'
import { Combobox, type Suggestion } from 'thestralui/combobox'
import { ComboboxFixture } from '../families/ComboboxFixture'

const many = Array.from({ length: 10000 }, (_, i) => ({
  value: String(i),
  label: 'Person ' + i,
}))
export function ComboboxCase() {
  const [data, setData] = useState<Suggestion[]>([])
  const request = useRef(0)
  return (
    <YStack width="100%" maxWidth={480} padding={16} gap={20}>
      <ComboboxFixture />
      <Combobox
        label="Directory"
        presentation="inline"
        direction="rtl"
        testID="directory"
        placeholder="Directory"
        options={many}
      />
      <Combobox
        label="Remote"
        presentation="inline"
        testID="remote"
        placeholder="Remote"
        options={data}
        filter="manual"
        onQueryChange={(q) => {
          const id = ++request.current
          setTimeout(
            () => {
              if (request.current === id)
                setData([{ value: q || 'empty', label: 'Found ' + q }])
            },
            q.length === 1 ? 300 : 5
          )
        }}
      />
    </YStack>
  )
}
