import { useMemo, type ReactNode } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { pageLanguage } from '../../../runtime/ports/input-controls'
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
            return (
              <ListItem
                key={id}
                testID={testID && testID + '-' + id}
                native={system}
                dir={direction}
                role="listitem"
                accessible
                aria-label={[title, description].filter(Boolean).join(', ')}
                aria-current={index === current ? 'step' : undefined}
                title={title}
                subTitle={description || undefined}
                separator={index < entries.length - 1}
                textProps={{ ellipsis: false }}
                {...(!system &&
                  index < entries.length - 1 && {
                    borderBottomWidth: 1,
                    borderColor: 'border-color' as const,
                  })}
              />
            )
          })}
        </View>
      )}
    </View>
  )
}
