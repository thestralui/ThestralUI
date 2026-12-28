import { Label, Switch, XStack } from 'thestralui'

export const summary = 'Turn a single preference on or off.'
export const variants =
  'Use defaultChecked for an initial value or checked with onCheckedChange for controlled state. Size selects a smaller or larger track.'
export const accessibility =
  'Associate the visible label with the switch. Keep that label stable as the checked state changes.'

export default function Example() {
  return (
    <XStack items="center" gap="3">
      <Label htmlFor="line-numbers">Show line numbers</Label>
      <Switch id="line-numbers" defaultChecked>
        <Switch.Thumb />
      </Switch>
    </XStack>
  )
}
