import { useMemo, useState, type ReactNode } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { ListItem } from '../list-item/list-item.skin'
import type { MilestoneListProps } from './steps.types'

function dateFormat(locale?: string) {
  if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return
  const options = { dateStyle: 'medium', timeStyle: 'short' } as const
  try {
    return new Intl.DateTimeFormat(locale, options)
  } catch {
    return new Intl.DateTimeFormat()
  }
}

export function uniqueMilestones(entries: MilestoneListProps['entries']) {
  const ids = new Set<string>()
  return entries.filter(({ id }) => {
    if (ids.has(id)) return false
    ids.add(id)
    return true
  })
}

type Props = MilestoneListProps & {
  system: boolean
  children?: ReactNode
  current?: number
  orientation?: 'vertical' | 'horizontal'
  marker?: (index: number) => ReactNode
  describe?: (index: number) => string
}

export function Milestones(props: Props) {
  const { system, entries, error, loading, onRetry, label, testID, current } = props
  const direction = useDirection(props.direction)
  const locale = props.locale ?? pageLanguage?.()
  const dates = useMemo(() => dateFormat(locale), [locale])
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const busy = useLeafMessage('kit.loading', 'Loading')
  const retry = useLeafMessage('kit.retry', 'Try again')
  const type = useControlTypography('body')
  const heading = useControlTypography('label')
  const supporting = useControlTypography('subheadline')
  const time = useControlTypography('footnote')
  const [width, setWidth] = useState(0)
  const large = useAccessibleLayout()
  const measure = props.orientation === 'horizontal' && !large
  const horizontal = measure && width >= Math.max(320, entries.length * 136)
  // System list cells have leading insets. Horizontal labels sit directly
  // under their markers, with the system progress track above them.
  const nativeRow = system && !isWeb && !horizontal
  const status = error || (loading ? busy : !entries.length ? empty : undefined)
  useStatus(isWeb ? '' : status)
  return (
    <View testID={testID} direction={direction} style={props.style} gap={12}>
      {status && (
        <Text
          {...type.text}
          color="color"
          role={error ? 'alert' : 'status'}
          aria-busy={!!(loading && !error)}
        >
          {status}
        </Text>
      )}
      {error && onRetry && (
        <Button native={system} alignSelf="flex-start" onPress={onRetry}>
          {retry}
        </Button>
      )}
      {props.children}
      {entries.length > 0 && (
        <View
          role="list"
          aria-label={label}
          accessible={false}
          flexDirection={horizontal ? 'row' : 'column'}
          onLayout={
            measure ? (event) => setWidth(event.nativeEvent.layout.width) : undefined
          }
          {...(isWeb && { render: 'ol' as const, padding: 0, margin: 0 })}
        >
          {entries.map(({ id, title, detail, at }, index) => {
            const date =
              at && Number.isFinite(at.getTime())
                ? (dates?.format(at) ?? at.toISOString())
                : undefined
            const description = [props.describe?.(index), detail, date]
              .filter(Boolean)
              .join(' · ')
            const last = index === entries.length - 1
            const filled = current !== undefined && index < current
            const line = filled ? 'color' : 'color/20'
            return (
              <View
                key={id}
                testID={testID && testID + '-' + id}
                {...(isWeb && { render: 'li' as const })}
                role="listitem"
                accessible
                aria-label={[title, description].filter(Boolean).join(', ')}
                aria-current={index === current ? 'step' : undefined}
                flexDirection={horizontal ? 'column' : 'row'}
                flex={horizontal ? 1 : undefined}
                minWidth={0}
                gap={horizontal || nativeRow ? 8 : 12}
              >
                <View
                  aria-hidden
                  alignItems="center"
                  flexDirection={horizontal ? 'row' : 'column'}
                  paddingTop={horizontal ? 0 : nativeRow ? 10 : current == null ? 4 : 0}
                  gap={4}
                >
                  {horizontal && (
                    <View
                      height={2}
                      flex={1}
                      backgroundColor={filled || index === current ? 'color' : 'color/20'}
                      opacity={index === 0 ? 0 : 1}
                    />
                  )}
                  {props.marker?.(index)}
                  {horizontal ? (
                    <View
                      height={2}
                      flex={1}
                      backgroundColor={line}
                      opacity={last ? 0 : 1}
                    />
                  ) : !last ? (
                    <View
                      width={2}
                      flex={1}
                      backgroundColor={line}
                      marginBottom={current == null ? 0 : 4}
                    />
                  ) : null}
                </View>
                <View
                  aria-hidden
                  flex={horizontal ? undefined : 1}
                  minWidth={0}
                  paddingInline={horizontal ? 6 : 0}
                  paddingTop={horizontal || nativeRow || current == null ? 0 : 3}
                  paddingBottom={horizontal || last ? 0 : nativeRow ? 8 : 20}
                  gap={3}
                >
                  {nativeRow ? (
                    <View borderRadius={12} overflow="hidden">
                      <ListItem
                        native
                        dir={direction}
                        title={title}
                        subTitle={[detail, date].filter(Boolean).join('\n') || undefined}
                        separator={false}
                      />
                    </View>
                  ) : (
                    <>
                      <Text
                        {...heading.text}
                        color="color"
                        textAlign={horizontal ? 'center' : undefined}
                      >
                        {title}
                      </Text>
                      {!!detail && (
                        <Text
                          {...supporting.text}
                          color="color/80"
                          textAlign={horizontal ? 'center' : undefined}
                        >
                          {detail}
                        </Text>
                      )}
                      {date && (
                        <Text
                          {...time.text}
                          color="color/65"
                          textAlign={horizontal ? 'center' : undefined}
                        >
                          {date}
                        </Text>
                      )}
                    </>
                  )}
                </View>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
