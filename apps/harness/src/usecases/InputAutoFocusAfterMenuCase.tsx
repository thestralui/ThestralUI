import {
  type ComponentProps,
  type ComponentRef,
  type ReactElement,
  useRef,
  useState,
} from 'react'
import { Button, Input, Menu, Text, YStack } from 'thestralui'

function FieldMenu({
  children,
  itemId,
  title,
  contentId,
  onPress,
  onCloseAutoFocus,
}: {
  children: ReactElement
  contentId: string
  itemId: string
  title: string
  onPress?: () => void
  onCloseAutoFocus?: ComponentProps<typeof Menu.Content>['onCloseAutoFocus']
}) {
  return (
    <Menu placement="bottom-start">
      <Menu.Trigger asChild>{children}</Menu.Trigger>
      <Menu.Portal zIndex={100}>
        <Menu.Content
          testID={contentId}
          onCloseAutoFocus={onCloseAutoFocus}
          minWidth={200}
          p="2"
          borderWidth={1}
          borderColor="border-color"
        >
          <Menu.Item testID={itemId} textValue={title} onPress={onPress}>
            <Menu.ItemTitle>{title}</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

export function InputAutoFocusAfterMenuCase() {
  const [visible, setVisible] = useState(false)
  const [redirected, setRedirected] = useState(false)
  const destination = useRef<ComponentRef<typeof Input>>(null)
  return (
    <YStack p="4" gap="4" alignItems="flex-start">
      <Input
        testID="autofocus-input"
        autoFocus
        aria-label="Working title"
        placeholder="Working title"
      />
      <FieldMenu
        contentId="menu-content"
        itemId="menu-item-show-input"
        title="Add caption"
        onPress={() => setVisible(true)}
      >
        <Button testID="menu-trigger">Caption options</Button>
      </FieldMenu>
      {visible && (
        <Input
          testID="after-menu-input"
          autoFocus
          aria-label="Caption"
          placeholder="Caption"
        />
      )}
      <Input
        ref={destination}
        testID="custom-focus-target"
        aria-label="Destination"
        placeholder="Destination"
      />
      <FieldMenu
        contentId="prevent-default-menu-content"
        itemId="prevent-default-menu-item"
        title="Go to destination"
        onCloseAutoFocus={(event) => {
          event.cancel()
          destination.current?.focus()
          setRedirected(true)
        }}
      >
        <Button testID="prevent-default-trigger">Destination options</Button>
      </FieldMenu>
      <Text testID="input-visible">{visible ? 'input-visible' : 'input-hidden'}</Text>
      <Text testID="prevent-default-status">{redirected && 'custom-focused'}</Text>
    </YStack>
  )
}
