import { presentationCorners } from './presentationMetrics'
import { presentationPalette } from './systemColorPalette'
import { useControlTypography } from './useControlTypography'
import { ButtonText, useButton } from '@thestralui/button'
import {
  getToken,
  getTokenValue,
  isWeb,
  Text,
  useMessages,
  useTheme,
  useThemeScheme,
  type ThestralUIElement,
  type Token,
} from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Image } from '@thestralui/image'
import { Input } from '@thestralui/input'
import { ScrollView } from '@thestralui/scroll-view'
import { YStack } from '@thestralui/stacks'
import { useCompactPresentation } from './useCompactPresentation'
import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { PresentationButton } from './PresentationButton'
import { PresentationPortal } from './PresentationPortal'
import { shareOptions } from './presentationHost'
import type { Presentation } from './presentationTypes'

function ActionButton(props: {
  children: ReactNode
  focusRef?: RefObject<ThestralUIElement | null>
  disabled?: boolean
  testID?: string
  onPress: () => void
}) {
  const { focusRef, ...action } = props
  const button = useButton(action)
  return <PresentationButton ref={focusRef} {...button.props} paddingHorizontal="3" />
}

export function PresentationSurface({ presentation }: { presentation: Presentation }) {
  const messages = useMessages()
  const titleType = useControlTypography('title')
  const bodyType = useControlTypography('body')
  const labelType = useControlTypography('label')
  const theme = useTheme()
  const cancelRef = useRef<ThestralUIElement>(null)
  const phoneSheet = useCompactPresentation() && presentation.kind !== 'alert'
  const destructiveColor = presentationPalette.destructive[useThemeScheme() ?? 'light']
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      presentation.kind === 'share'
        ? []
        : (presentation.request.fields ?? []).map((field) => [
            field.id,
            field.value ?? '',
          ])
    )
  )
  const close = () =>
    presentation.kind === 'share'
      ? presentation.finish({ completed: false, activityType: null })
      : presentation.finish({ action: null, values })
  const title =
    presentation.request.title ??
    (presentation.kind === 'share'
      ? (presentation.request.shareLabel ?? messages['presentation.share'])
      : '')
  const requestClose = () => {
    if (!busy) close()
  }
  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <PresentationPortal compact={phoneSheet} onRequestClose={requestClose}>
        <Dialog.Overlay
          backgroundColor={theme.scrim ? 'scrim' : presentationPalette.scrim}
        />
        <Dialog.Content
          borderRadius={
            isWeb
              ? (getTokenValue('6' as Token, 'radius') ?? presentationCorners.dialog)
              : presentationCorners.material
          }
          borderBottomLeftRadius={phoneSheet ? 0 : undefined}
          borderBottomRightRadius={phoneSheet ? 0 : undefined}
          bordered={isWeb}
          elevate
          maxWidth={phoneSheet ? '100%' : 460}
          width={phoneSheet ? '100%' : '90%'}
          maxHeight="85%"
          padding="5"
          style={
            phoneSheet
              ? {
                  paddingBottom: `max(${getToken('5' as Token, 'space') ?? '0px'}, env(safe-area-inset-bottom))`,
                }
              : undefined
          }
          backgroundColor="background"
          aria-label={title}
          onOpenAutoFocus={
            isWeb
              ? (event) => {
                  if (!cancelRef.current) return
                  cancelRef.current.focus({ preventScroll: true })
                  event.cancel()
                }
              : undefined
          }
        >
          <ScrollView keyboardShouldPersistTaps="handled" flexShrink={1}>
            <YStack gap="2">
              <Dialog.Title {...titleType.text} color="color">
                {title}
              </Dialog.Title>
              {presentation.kind === 'share' ? (
                <>
                  {presentation.request.items.map((item, index) =>
                    item.type === 'image' ? (
                      <Image
                        key={index}
                        src={item.value}
                        alt={item.name ?? ''}
                        width="100%"
                        height={120}
                        objectFit="contain"
                      />
                    ) : (
                      <Text
                        {...bodyType.text}
                        color="color"
                        userSelect="text"
                        key={index}
                      >
                        {item.value}
                      </Text>
                    )
                  )}
                  {shareOptions(presentation.request).map((option) => (
                    <ActionButton
                      key={option.id}
                      disabled={busy}
                      testID={option.id}
                      onPress={async () => {
                        try {
                          setBusy(true)
                          presentation.finish(await option.run())
                        } catch (cause) {
                          setError(String(cause))
                          setBusy(false)
                        }
                      }}
                    >
                      <ButtonText {...labelType.text} color="color">
                        {option.label}
                      </ButtonText>
                    </ActionButton>
                  ))}
                  {error && (
                    <Text {...bodyType.text} role="alert" color={destructiveColor}>
                      {error}
                    </Text>
                  )}
                  <ActionButton disabled={busy} onPress={close}>
                    <ButtonText {...labelType.text} color="color">
                      {presentation.request.cancelLabel ??
                        messages['presentation.cancel']}
                    </ButtonText>
                  </ActionButton>
                </>
              ) : (
                <>
                  {presentation.request.message && (
                    <Dialog.Description {...bodyType.text} color="color">
                      {presentation.request.message}
                    </Dialog.Description>
                  )}
                  {presentation.request.fields?.map((field) => (
                    <Input
                      {...bodyType.text}
                      key={field.id}
                      testID={field.id}
                      aria-label={field.label ?? field.placeholder ?? field.id}
                      placeholder={field.placeholder}
                      color="color"
                      placeholderTextColor={
                        theme['placeholder-color'] ? 'placeholder-color' : 'color'
                      }
                      backgroundColor="background"
                      secureTextEntry={field.secure}
                      value={values[field.id]}
                      onChangeText={(value) =>
                        setValues({ ...values, [field.id]: value })
                      }
                    />
                  ))}
                  {presentation.request.actions.map((action) => (
                    <ActionButton
                      key={action.id}
                      focusRef={
                        presentation.kind === 'alert' &&
                        !presentation.request.fields?.length &&
                        action.role === 'cancel' &&
                        !action.disabled
                          ? cancelRef
                          : undefined
                      }
                      testID={action.id}
                      disabled={action.disabled}
                      onPress={() => presentation.finish({ action: action.id, values })}
                    >
                      <ButtonText
                        {...labelType.text}
                        color={action.role === 'destructive' ? destructiveColor : 'color'}
                      >
                        {action.title}
                      </ButtonText>
                    </ActionButton>
                  ))}
                </>
              )}
            </YStack>
          </ScrollView>
        </Dialog.Content>
      </PresentationPortal>
    </Dialog>
  )
}
