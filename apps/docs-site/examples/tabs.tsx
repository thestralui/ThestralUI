import { Tabs, Text } from 'thestralui'

export const summary = 'Switch between two related schedules without leaving the page.'
export const variants =
  'Use orientation for horizontal or vertical tab lists. Manual activation lets users move focus before selecting a panel.'
export const accessibility =
  'Name the tab list and pair every tab value with a matching panel. Keep each tab’s label short and distinct.'

export default function Example() {
  return (
    <Tabs defaultValue="morning">
      <Tabs.List aria-label="Daily schedule">
        <Tabs.Tab value="morning">Morning</Tabs.Tab>
        <Tabs.Tab value="evening">Evening</Tabs.Tab>
      </Tabs.List>
      <Tabs.Content value="morning" p="2">
        <Text>9 am · Archive tour</Text>
      </Tabs.Content>
      <Tabs.Content value="evening" p="2">
        <Text>6 pm · Open reading</Text>
      </Tabs.Content>
    </Tabs>
  )
}
