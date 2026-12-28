import { useState } from 'react'
import {
  Accordion,
  Anchor,
  Avatar,
  Button,
  Checkbox,
  Collapsible,
  Dialog,
  Field,
  Input,
  Progress,
  RadioGroup,
  Select,
  Slider,
  Spinner,
  Switch,
  Tabs,
  Text,
  TextArea,
  ToggleGroup,
  YStack,
} from 'thestralui'

const choices = ['東京', '大阪', '京都']

function KeyboardTabs({ manual }: { manual?: boolean }) {
  return (
    <Tabs
      defaultValue={choices[0]}
      orientation={manual ? 'vertical' : 'horizontal'}
      activationMode={manual ? 'manual' : 'automatic'}
    >
      <Tabs.List aria-label={manual ? '手動' : '自動'}>
        {choices.map((name, index) => (
          <Tabs.Tab key={name} value={name} disabled={index === 1}>
            {name}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {choices.map((name) => (
        <Tabs.Content key={name} value={name}>
          <Text>{name}</Text>
        </Tabs.Content>
      ))}
    </Tabs>
  )
}

const fieldLabels = {
  input: '名前',
  textarea: '住所',
  checkbox: '確認',
  switch: '通知',
  radio: '色',
  select: '都市',
  slider: '音量',
} as const

function ContractField({
  kind,
  mode,
}: {
  kind: keyof typeof fieldLabels
  mode?: 'readonly' | 'disabled'
}) {
  const { ariaProps } = Field.useFieldControl()
  const readOnly = mode === 'readonly'
  const disabled = mode === 'disabled'
  const widgetProps = {
    ...ariaProps,
    disabled,
    ...(readOnly && { 'aria-readonly': true }),
  }
  switch (kind) {
    case 'input':
      return (
        <Input
          {...widgetProps}
          readOnly={readOnly}
          name="name"
          defaultValue={readOnly ? '保存' : undefined}
          required
        />
      )
    case 'textarea':
      return (
        <TextArea
          {...widgetProps}
          readOnly={readOnly}
          name="address"
          defaultValue={readOnly ? '保存' : undefined}
          required
        />
      )
    case 'checkbox':
      return <Checkbox {...widgetProps} checked={readOnly ? false : undefined} required />
    case 'switch':
      return <Switch {...widgetProps} checked={readOnly ? false : undefined} required />
    case 'radio':
      return (
        <RadioGroup
          {...widgetProps}
          required
          value={readOnly ? choices[0] : undefined}
          defaultValue={choices[0]}
        >
          {choices.map((value, index) => (
            <RadioGroup.Item
              key={value}
              value={value}
              disabled={index === 1}
              aria-label={value}
            />
          ))}
        </RadioGroup>
      )
    case 'select':
      return (
        <Select
          value={readOnly ? choices[0] : undefined}
          defaultValue={choices[0]}
          open={readOnly ? false : undefined}
        >
          <Select.Trigger {...widgetProps} aria-required>
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            <Select.Viewport>
              {choices.map((value) => (
                <Select.Item key={value} value={value}>
                  <Select.ItemText>{value}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select>
      )
    case 'slider':
      return (
        <Slider
          min={0}
          max={10}
          defaultValue={[5]}
          value={readOnly ? [5] : undefined}
          disabled={disabled}
          width={180}
        >
          <Slider.Track />
          <Slider.Thumb
            index={0}
            {...ariaProps}
            aria-readonly={readOnly || undefined}
            aria-required
          />
        </Slider>
      )
  }
}

export function FieldModesCase() {
  return (
    <YStack gap="3">
      {Object.entries(fieldLabels).map(([kind, label]) => (
        <YStack key={kind}>
          <Button>{label}の前</Button>
          {(['readonly', 'disabled'] as const).map((mode) => (
            <Field key={mode}>
              <Field.Label>
                {label} {mode}
              </Field.Label>
              <ContractField kind={kind as keyof typeof fieldLabels} mode={mode} />
            </Field>
          ))}
          <Button>{label}の後</Button>
        </YStack>
      ))}
    </YStack>
  )
}

function ContractDialogs() {
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  const [launcher, setLauncher] = useState(true)
  return (
    <>
      <Button>戻る</Button>
      <Dialog open={outer} onOpenChange={setOuter}>
        {launcher && (
          <Dialog.Trigger asChild>
            <Button>開く</Button>
          </Dialog.Trigger>
        )}
        <Dialog.Portal>
          <Dialog.Content>
            <Dialog.Title>親</Dialog.Title>
            <Dialog.Description>外側のダイアログ</Dialog.Description>
            <Button
              onPress={() => {
                setLauncher(false)
                setOuter(false)
              }}
            >
              起動元を削除
            </Button>
            <Dialog open={inner} onOpenChange={setInner}>
              <Dialog.Trigger asChild>
                <Button>子を開く</Button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Content>
                  <Dialog.Title>子</Dialog.Title>
                  <Dialog.Description>内側のダイアログ</Dialog.Description>
                  <Button
                    onPress={() => {
                      setInner(false)
                      setOuter(false)
                    }}
                  >
                    両方閉じる
                  </Button>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog>
            <Dialog.Close asChild>
              <Button>閉じる</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  )
}

function SiblingDialogs() {
  const [first, setFirst] = useState(false)
  const [second, setSecond] = useState(false)
  const closeBoth = () => {
    setFirst(false)
    setSecond(false)
  }
  return (
    <>
      {(
        [
          ['左', first, setFirst],
          ['右', second, setSecond],
        ] as const
      ).map(([name, open, setOpen]) => (
        <Dialog key={name} modal={false} open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <Button>{name}を開く</Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content onInteractOutside={(event) => event.cancel()}>
              <Dialog.Title>{name}</Dialog.Title>
              <Dialog.Description>{name}の設定</Dialog.Description>
              <Button onPress={closeBoth}>すべて閉じる</Button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      ))}
    </>
  )
}

export function KeyboardContractsCase() {
  const [submitted, setSubmitted] = useState('')
  return (
    <YStack gap="3">
      <KeyboardTabs />
      <KeyboardTabs manual />
      <Accordion type="single" collapsible>
        {choices.map((name, index) => (
          <Accordion.Item key={name} value={name} disabled={index === 1}>
            <Accordion.Header>
              <Accordion.Trigger aria-label={'情報' + name}>
                <Text>{name}</Text>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>
              <Text>{name}</Text>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion>
      <ToggleGroup type="multiple" aria-label="配置" defaultValue={[choices[0]]}>
        {choices.map((name, index) => (
          <ToggleGroup.Item
            key={name}
            value={name}
            disabled={index === 1}
            aria-label={name}
          >
            <Text>{name}</Text>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup>
      <Button icon={<svg aria-hidden="true" />} aria-label="編集" />
      <Anchor href="#契約">العقد</Anchor>
      <Progress value={40} aria-label="転送">
        <Progress.Indicator />
      </Progress>
      <Spinner aria-label="読込" />
      <Avatar size="10">
        <Avatar.Image
          aria-label="山田"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        />
      </Avatar>
      <Collapsible>
        <Collapsible.Trigger asChild>
          <Button>詳細</Button>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Text>説明</Text>
        </Collapsible.Content>
      </Collapsible>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(
            JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))
          )
        }}
      >
        <Input name="readonly" readOnly defaultValue="保存" aria-label="読取専用" />
        <Input name="disabled" disabled defaultValue="秘密" aria-label="無効" />
        {Object.entries(fieldLabels).map(([kind, label]) => (
          <Field key={kind} invalid>
            <Field.Label>{label}</Field.Label>
            <ContractField kind={kind as keyof typeof fieldLabels} />
            <Field.Error match>{label}を確認</Field.Error>
          </Field>
        ))}
        <Button type="submit">送信</Button>
        <output aria-label="送信結果">{submitted}</output>
      </form>
      <ContractDialogs />
      <SiblingDialogs />
    </YStack>
  )
}
