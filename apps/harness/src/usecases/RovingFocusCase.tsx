import { RadioGroup, Tabs, Text, ToggleGroup, View, YStack } from 'thestralui'

export function RovingFocusCase() {
  const tabs = ['a', 'b', 'c']
  return (
    <YStack padding="3" gap="3">
      <View testID="before" tabIndex={0} height={20} width={20} />
      <Tabs orientation="horizontal" defaultValue="a">
        <Tabs.List aria-label="Letters" testID="tabs-list">
          {tabs.map((id) => (
            <Tabs.Tab key={id} value={id} disabled={id === 'b'} testID={`tab-${id}`}>
              {id.toUpperCase()}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {tabs.map((id) => (
          <Tabs.Content value={id} key={id} />
        ))}
      </Tabs>
      <ToggleGroup
        type="single"
        orientation="horizontal"
        testID="toggle-group"
        aria-label="Alignment"
      >
        {['left', 'center'].map((value) => (
          <ToggleGroup.Item key={value} value={value} testID={`toggle-${value}`}>
            <Text>{value}</Text>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup>
      <RadioGroup defaultValue="one" aria-label="Number" testID="radio-group">
        {['one', 'two'].map((value) => (
          <RadioGroup.Item
            key={value}
            value={value}
            id={value}
            testID={`radio-${value}`}
            aria-label={value}
          >
            <RadioGroup.Indicator />
          </RadioGroup.Item>
        ))}
      </RadioGroup>
      <View testID="after" tabIndex={0} height={20} width={20} />
    </YStack>
  )
}
