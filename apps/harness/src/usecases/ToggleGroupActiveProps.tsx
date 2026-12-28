import { useState } from 'react'
import { Text, ToggleGroup, useToggleGroupItem } from 'thestralui'

function SelectionMark({ value }: { value: string }) {
  const { active } = useToggleGroupItem()
  return (
    <Text id={`custom-item-${value}`} data-active={String(active)}>
      {value}
    </Text>
  )
}

export function ToggleGroupActiveProps() {
  const [selected, select] = useState('option1')
  return (
    <ToggleGroup
      id="toggle-group"
      aria-label="Choose an option"
      type="single"
      disableDeactivation
      value={selected}
      onValueChange={select}
    >
      {[1, 2, 3].map((number) => {
        const value = `option${number}`
        return (
          <ToggleGroup.Item key={value} id={`item-${number}`} value={value}>
            <SelectionMark value={value} />
          </ToggleGroup.Item>
        )
      })}
    </ToggleGroup>
  )
}
