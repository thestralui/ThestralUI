import { Input, Label, Switch, YStack } from 'thestralui'

export function LabelFixture() {
  return (
    <YStack width="100%" maxWidth={400} padding="4" gap="2">
      <Label htmlFor="entry-name">Name</Label>
      <Input id="entry-name" />
      <Label htmlFor="entry-notify">Notify on review</Label>
      <Switch id="entry-notify">
        <Switch.Thumb transition="quickest" />
      </Switch>
    </YStack>
  )
}
