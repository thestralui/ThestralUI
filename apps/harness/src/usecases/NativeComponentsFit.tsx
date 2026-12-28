import { Fragment, useState, type ComponentType, type ReactNode } from 'react'
import {
  Accordion,
  Card,
  Checkbox,
  Collapsible,
  Input,
  isWeb,
  ListItem,
  Progress,
  RadioGroup,
  Separator,
  Tabs,
  Text,
  TooltipSimple,
  View,
  YStack,
} from 'thestralui'
import {
  cardWidth,
  componentExamples,
  type ComponentExample,
} from './nativeComponentNames'

type ExampleProps = {
  name: ComponentExample
  Center?: ComponentType<{ children: ReactNode }>
}

function Mailboxes({ children }: { children: ReactNode }) {
  if (!isWeb) return children
  return (
    <YStack role="list" aria-label="Mailboxes">
      {children}
    </YStack>
  )
}

function TabPanels({ testID }: { testID?: string }) {
  return (
    <>
      {isWeb && (
        <Tabs.Content value="one" width="100%">
          <Text>Overview</Text>
        </Tabs.Content>
      )}
      <Tabs.Content value="two" width={isWeb ? '100%' : undefined}>
        <Text testID={testID}>More</Text>
      </Tabs.Content>
    </>
  )
}

function Example({ name, Center = Fragment }: ExampleProps) {
  const testID = 'control-' + name
  switch (name) {
    case 'Progress':
    case 'ProgressIndeterminate':
      return (
        <Progress
          native
          testID={testID}
          aria-label={name === 'Progress' ? 'File upload' : 'Connecting'}
          value={name === 'Progress' ? 60 : null}
        />
      )
    case 'ProgressTint':
      return (
        <Progress
          native
          testID={testID}
          aria-label="Setup progress"
          value={1.25}
          max={5}
          tintColor="#e06030"
          trackColor="#8255aa"
        />
      )
    case 'DrawnProgress':
      return (
        <Progress testID={testID} aria-label="File download" value={60}>
          <Progress.Indicator bg="color" />
        </Progress>
      )
    case 'Accordion':
      return (
        <Accordion native type="single" collapsible>
          <Accordion.Item value="details">
            <Accordion.Header>
              <Accordion.Trigger testID={testID}>
                <Text>Details</Text>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>
              <Text testID="details-body">More</Text>
            </Accordion.Content>
          </Accordion.Item>
        </Accordion>
      )
    case 'Collapsible':
      return (
        <Collapsible native>
          <Collapsible.Trigger testID={testID}>
            <Text>Details</Text>
          </Collapsible.Trigger>
          <Collapsible.Content>
            <Text testID="details-body">More</Text>
          </Collapsible.Content>
        </Collapsible>
      )
    case 'ListItem':
      return (
        <Mailboxes>
          <ListItem
            native
            testID={testID}
            title="Inbox"
            subTitle="Unread"
            accessory="disclosure"
          />
        </Mailboxes>
      )
    case 'Separator':
      return <Separator native testID={testID} />
    case 'SeparatorVertical':
      return (
        <YStack height={64} alignItems="center">
          <Center>
            <Separator native vertical testID={testID} alignSelf="center" height={64} />
          </Center>
        </YStack>
      )
    case 'Card':
    case 'CardOutlined':
    case 'CardElevated':
      return (
        <Card
          native
          testID={testID}
          variant={
            name === 'CardOutlined'
              ? 'outlined'
              : name === 'CardElevated'
                ? 'elevated'
                : 'filled'
          }
        >
          <View height={64} testID="card-child" />
        </Card>
      )
    case 'Checkbox':
    case 'CheckboxMixed':
      return (
        <YStack alignItems="center">
          <Checkbox
            native
            testID={testID}
            aria-label="Read"
            defaultChecked={name === 'Checkbox' ? true : 'indeterminate'}
          />
        </YStack>
      )
    case 'RadioGroup':
      return (
        <RadioGroup native defaultValue="a" alignItems="center">
          <RadioGroup.Item testID={testID} value="a" aria-label="One" />
        </RadioGroup>
      )
    case 'Tooltip':
      return <TooltipTarget testID={testID} />
    case 'Tabs':
      return (
        <Tabs native defaultValue="one">
          <Tabs.List testID={testID}>
            <Tabs.Tab value="one">One</Tabs.Tab>
            <Tabs.Tab value="two">Two</Tabs.Tab>
          </Tabs.List>
          <TabPanels testID="second-body" />
        </Tabs>
      )
    case 'Input':
      return <Input native testID={testID} aria-label="Name" placeholder="Name" />
  }
}

function TooltipTarget({ testID }: { testID: string }) {
  const [presses, setPresses] = useState(0)
  return (
    <View testID={`tooltip-presses-${presses}`}>
      <TooltipSimple native label="Details">
        <View
          testID={testID}
          onPress={() => setPresses((n) => n + 1)}
          width={160}
          height={48}
        />
      </TooltipSimple>
    </View>
  )
}

// Keep the public layout props outside style so an adapter that forwards
// only a style object cannot pass by accident.
export function ComponentLayout() {
  const frame = {
    width: 136,
    maxWidth: 128,
    alignSelf: 'flex-start',
    marginHorizontal: 8,
    paddingHorizontal: 4,
    flexShrink: 1,
  } as const
  return (
    <Card width={160} testID="layout-card">
      <Progress
        native
        {...frame}
        testID="layout-Progress"
        aria-label="Photo upload"
        value={45}
      />
      <Mailboxes>
        <ListItem native {...frame} testID="layout-ListItem" title="Inbox" />
      </Mailboxes>
      <Tabs native defaultValue="one">
        <Tabs.List {...frame} testID="layout-Tabs">
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two">Two</Tabs.Tab>
        </Tabs.List>
        {isWeb && <TabPanels />}
      </Tabs>
      <View flexDirection="row">
        <View width={40} />
        <Progress
          native
          flex={1}
          testID="flex-Progress"
          aria-label="Video upload"
          value={45}
        />
      </View>
      <View flexDirection="row" role="list" aria-label="Mailboxes">
        <View width={40} />
        <ListItem native flex={1} testID="flex-ListItem" title="Inbox" />
      </View>
      <Tabs
        native
        defaultValue="one"
        flexDirection="row"
        flexWrap={isWeb ? 'wrap' : undefined}
      >
        <View width={40} />
        <Tabs.List flex={1} testID="flex-Tabs">
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two">Two</Tabs.Tab>
        </Tabs.List>
        {isWeb && <TabPanels />}
      </Tabs>
      <View flexDirection="row" alignItems="center">
        <Separator native testID="separator-before" />
        <View width={40} flexShrink={0} testID="separator-label">
          <Text textAlign="center">or</Text>
        </View>
        <Separator native testID="separator-after" />
      </View>
    </Card>
  )
}

export function ComponentCard({ name, Center }: ExampleProps) {
  return (
    <Card
      width={cardWidth(name)}
      testID={'container-' + name}
      backgroundColor="transparent"
      borderRadius={0}
    >
      <Example name={name} Center={Center} />
    </Card>
  )
}

export function NativeComponentsFit() {
  return (
    <YStack gap={8}>
      <ComponentLayout />
      {componentExamples.map((name) => (
        <ComponentCard key={name} name={name} />
      ))}
    </YStack>
  )
}
