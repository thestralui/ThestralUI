import { Button, Popover, View } from 'thestralui'

export function PopoverFirstOpenEnterCase() {
  const panel = <View width={200} height={100} backgroundColor="color-7" />
  return (
    <View p="8">
      <Popover>
        <Popover.Trigger asChild>
          <Button testID="first-open-trigger">Inspect opacity</Button>
        </Popover.Trigger>
        <Popover.Content
          opacity="enter:0 exit:0"
          transition="300ms"
          testID="first-open-content"
        >
          {panel}
        </Popover.Content>
      </Popover>
    </View>
  )
}
