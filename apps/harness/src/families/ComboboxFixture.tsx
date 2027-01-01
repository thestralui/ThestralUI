import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { Combobox } from 'thestralui/combobox'

const options = [
  { value: 'a', label: 'Alex', keywords: ['design'], testID: 'alex-design' },
  { value: 'b', label: 'Alex', keywords: ['research'], testID: 'alex-research' },
  { value: 'c', label: 'Charlie', disabled: true },
  { value: 'd', label: 'Dina', testID: 'dina' },
]
export function ComboboxFixture() {
  const [owner, setOwner] = useState('')
  const [people, setPeople] = useState(['d'])
  return (
    <YStack gap={12}>
      <Text>Owner</Text>
      <Combobox
        native={false}
        label="Owner"
        options={options}
        testID="owner"
        placeholder="Search by skill"
        value={owner}
        onValueChange={setOwner}
      />
      <Text testID="owner-value">{'Owner ID ' + owner}</Text>
      <Text>Reviewers</Text>
      <Combobox
        native
        multiple
        label="Reviewers"
        options={options}
        testID="reviewers"
        placeholder="Add people"
        value={people}
        onValueChange={setPeople}
      />
      <Text testID="reviewer-values">{'Reviewers ' + people.join(',')}</Text>
    </YStack>
  )
}
