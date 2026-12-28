import { Menu } from '@thestralui/menu'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

function Independent({ name }: { name: string }) {
  const disabled = name === 'Disabled'
  const action = `${name} action`
  return (
    <Menu placement="bottom-start">
      <Menu.Trigger disabled={disabled} asChild>
        <Button disabled={disabled} data-testid={`trigger-${name}`}>
          {name}
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          data-testid={`content-${name}`}
          minWidth={180}
          bg="background"
          p="2"
          borderRadius="3"
          borderWidth={1}
          borderColor="border-color"
          boxShadow="0 4px 12px shadow-color"
        >
          <Menu.Group>
            <Menu.Item textValue={action} data-testid={`item-${name}`} p="2">
              <Menu.ItemTitle>{action}</Menu.ItemTitle>
            </Menu.Item>
          </Menu.Group>
          <Menu.Sub>
            <Menu.SubTrigger data-testid={`sub-${name}`} textValue="More" p="2">
              <Menu.ItemTitle>More</Menu.ItemTitle>
            </Menu.SubTrigger>
            <Menu.Portal>
              <Menu.SubContent data-testid={`sub-content-${name}`}>
                <Menu.Item textValue="Nested action">
                  <Menu.ItemTitle>Nested action</Menu.ItemTitle>
                </Menu.Item>
              </Menu.SubContent>
            </Menu.Portal>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

function Shared({ kind }: { kind: 'isolation' | 'shared' }) {
  const [open, change] = useState(false)
  const [selected, select] = useState('Alpha')
  const names =
    kind === 'isolation'
      ? ['Alpha', 'Beta', 'Disabled', 'Gamma']
      : ['Alpha', 'Beta', 'Gamma']
  function trigger(name: string, grouped: boolean) {
    const activate = grouped ? () => select(name) : undefined
    return (
      <Menu.Trigger
        key={name}
        asChild
        disabled={name.includes('Disabled')}
        onFocus={activate}
        onMouseEnter={activate}
      >
        <Button data-testid={`${kind}-${name}`}>{name}</Button>
      </Menu.Trigger>
    )
  }
  return (
    <Menu placement="bottom-start" onOpenChange={change} open={open}>
      <Menu.TriggerGroup data-testid="group-shared" gap="2">
        {names.map((name) => trigger(name, true))}
      </Menu.TriggerGroup>
      <Menu.TriggerGroup data-testid="group-shared-other" gap="2">
        {trigger('Separate', true)}
      </Menu.TriggerGroup>
      {kind === 'isolation' &&
        ['Ungrouped', 'UngroupedDisabled'].map((name) => trigger(name, false))}
      <Menu.Portal>
        <Menu.Content minWidth={180} data-testid={`${kind}-content`}>
          <Menu.Item data-testid={`${kind}-item`} textValue={selected}>
            <Menu.ItemTitle>{selected}</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

function MixedTargets() {
  const [open, change] = useState(false)
  const [owner, select] = useState('First')
  const [checked, check] = useState(false)
  return (
    <Menu placement="bottom-start" offset={0} open={open} onOpenChange={change}>
      <YStack gap={24} alignItems="flex-start">
        {['First', 'Second'].map((name) => {
          const activate = () => {
            if (!open) select(name)
          }
          return (
            <Menu.Trigger
              key={name}
              data-testid={`mixed-${name}`}
              onPress={activate}
              onFocus={activate}
              onMouseEnter={(event) => {
                if (open) event.preventDefault()
                else activate()
              }}
            >
              <Text>{name} menu</Text>
            </Menu.Trigger>
          )
        })}
        {['one', 'two'].map((key) => (
          <Menu.TriggerGroup key={key}>
            <Menu.Trigger asChild>
              <Button>Grouped {key}</Button>
            </Menu.Trigger>
          </Menu.TriggerGroup>
        ))}
      </YStack>
      <Menu.Portal>
        <Menu.Content
          data-testid="mixed-content"
          width={195}
          padding={4}
          opacity="enter:0 exit:0"
          transition={{ duration: 75 }}
        >
          <Menu.CheckboxItem
            data-testid="mixed-check"
            textValue={`${owner} check`}
            height={32}
            py={6}
            checked={checked}
            onCheckedChange={check}
            onSelect={(event) => event.preventDefault()}
          >
            <Menu.ItemTitle lineHeight="30px">{owner} check</Menu.ItemTitle>
          </Menu.CheckboxItem>
          <Menu.Item height={32} py={6} textValue={`${owner} action`}>
            <Menu.ItemTitle>{owner} action</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}
export function MenuTriggerGroupCase() {
  return (
    <YStack padding="4" gap="4">
      <MixedTargets />
      <Menu.TriggerGroup data-testid="group-primary" gap="2">
        {['File', 'Disabled', 'Edit', 'View'].map((name) => (
          <Independent key={name} name={name} />
        ))}
      </Menu.TriggerGroup>
      <Menu.TriggerGroup data-testid="group-other" gap="2">
        <Independent name="Other" />
      </Menu.TriggerGroup>
      <Independent name="Ungrouped" />
      <Shared kind="shared" />
      <Shared kind="isolation" />
      <Menu.TriggerGroup data-testid="group-rtl" gap="2" dir="rtl">
        {['First', 'Second'].map((name) => (
          <Independent key={name} name={name} />
        ))}
      </Menu.TriggerGroup>
      <Button data-testid="outside">Outside</Button>
    </YStack>
  )
}
