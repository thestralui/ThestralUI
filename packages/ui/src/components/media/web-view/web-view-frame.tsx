import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useEffect, useRef, type ReactNode } from 'react'
import { PresentationButton } from '../../actions/button/presentation-button'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import type { WebViewProps, WebViewNavigationState } from './web-view-types'

export type DocumentAction = 'back' | 'forward' | 'retry'

export function WebViewFrame(props: Parameters<typeof WebViewFrameContent>[0]) {
  if (!useDrawnControl('WebView', 'WebViewFrame')) return null
  return <WebViewFrameContent {...props} />
}

function WebViewFrameContent({
  children,
  height = 360,
  testID,
  labels,
  loadingPlaceholder,
  state,
  navigate,
  onNavigationStateChange,
}: Omit<WebViewProps, 'source'> & {
  state: WebViewNavigationState
  navigate: (action: DocumentAction) => void
  children: ReactNode
}) {
  const messages = useMessages()
  const body = useControlTypography('body')
  const label = useControlTypography()
  const notify = useRef(onNavigationStateChange)
  useEffect(() => {
    notify.current = onNavigationStateChange
  }, [onNavigationStateChange])
  const { status, url, canGoBack, canGoForward } = state
  useEffect(() => {
    notify.current?.({ status, url, canGoBack, canGoForward })
  }, [status, url, canGoBack, canGoForward])

  function actionButton(action: DocumentAction, name: string, disabled = false) {
    return (
      <PresentationButton
        aria-label={name}
        disabled={disabled}
        aria-disabled={disabled}
        testID={testID && `${testID}-${action}`}
        paddingHorizontal="3"
        opacity={disabled ? 0.48 : 1}
        onPress={() => navigate(action)}
      >
        <Text {...label.text} color="color">
          {name}
        </Text>
      </PresentationButton>
    )
  }
  return (
    <View testID={testID} height={height} minWidth={0} alignSelf="stretch">
      {(canGoBack || canGoForward) && (
        <View flexDirection="row" flexWrap="wrap" gap="1">
          {actionButton('back', labels?.back ?? messages['reader.back'], !canGoBack)}
          {actionButton(
            'forward',
            labels?.forward ?? messages['reader.forward'],
            !canGoForward
          )}
        </View>
      )}
      <View flex={1} minHeight={0}>
        <View
          flex={1}
          minHeight={0}
          opacity={status === 'ready' ? 1 : 0}
          pointerEvents={status === 'ready' ? 'auto' : 'none'}
          aria-hidden={status !== 'ready'}
          importantForAccessibility={status === 'ready' ? 'auto' : 'no-hide-descendants'}
        >
          {children}
        </View>
        {status === 'loading' && loadingPlaceholder != null ? (
          <View
            position="absolute"
            width="100%"
            height="100%"
            role="status"
            accessible
            aria-label={labels?.loading ?? messages['reader.loading']}
            accessibilityLiveRegion="polite"
          >
            <View flex={1} aria-hidden importantForAccessibility="no-hide-descendants">
              {loadingPlaceholder}
            </View>
          </View>
        ) : (
          status !== 'ready' && (
            <View
              position="absolute"
              width="100%"
              height="100%"
              alignItems="center"
              justifyContent="center"
              gap="2"
            >
              <Text
                {...body.text}
                color="color"
                role="status"
                accessibilityLiveRegion="polite"
              >
                {status === 'error'
                  ? (labels?.error ?? messages['reader.error'])
                  : (labels?.loading ?? messages['reader.loading'])}
              </Text>
              {status === 'error' &&
                actionButton('retry', labels?.retry ?? messages['reader.retry'])}
            </View>
          )
        )}
      </View>
    </View>
  )
}
