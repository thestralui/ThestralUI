import { useState } from 'react'
import { style, styled, Text, ToggleGroup } from 'thestralui'

const Item = styled(ToggleGroup.Item, {
  width: 120,
  height: 40,
  variants: {
    filled: { true: { backgroundColor: 'red' } },
    primary: { true: { borderColor: 'blue', borderWidth: 2 } },
  } as const,
})
const selected = style({ backgroundColor: 'green' })

export function ToggleGroupFilledActiveCase() {
  const [value, setValue] = useState('a')
  return (
    <ToggleGroup
      id="tg-filled"
      type="single"
      aria-label="Choice"
      value={value}
      disableDeactivation
      onValueChange={setValue}
    >
      {['a', 'b', 'c'].map((key) => {
        const filled = key !== 'c'
        const id = `${filled ? 'filled' : 'primary'}-${key}`
        return (
          <Item
            key={key}
            value={key}
            id={id}
            filled={filled}
            primary={!filled}
            activeStyle={selected}
          >
            <Text color={value === key ? 'white' : filled ? 'black' : 'color'}>{id}</Text>
          </Item>
        )
      })}
    </ToggleGroup>
  )
}
