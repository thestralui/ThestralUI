import { Fragment, useId, useMemo } from 'react'
import { useActiveItem } from '../../../behaviors/collection/active-item'
import { useListWindow } from '../../../behaviors/collection/window'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ScrollView } from '../../layout/scroll-view'
import { isWeb } from '../../../runtime/environment'
import { getSelectListboxProps } from './selection-controller'
import { findPrefix } from './choice-wheel.model'
import type { SystemPickerProps } from './system-picker.types'

export function PickerList({
  label,
  options,
  value,
  direction,
  locale,
  disabled,
  onValueChange,
  typographyRole,
  testID,
}: SystemPickerProps & { locale?: string }) {
  const items = useMemo(
    () => options.map((o) => ({ id: o.value, disabled: o.disabled })),
    [options]
  )
  const active = useActiveItem(items, value)
  const type = useControlTypography(typographyRole ?? 'body')
  const { rows, tail, scrollProps } = useListWindow(
    items,
    active.index,
    Math.max(48, type.token.lineHeight + 12)
  )
  const id = useId()
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  const page = numberFormat({}, locale).format(50)
  return (
    <View direction={direction} gap={4}>
      <View
        role={
          isWeb
            ? (getSelectListboxProps('single').role as React.ComponentProps<
                typeof View
              >['role'])
            : 'list'
        }
        aria-label={label}
        aria-activedescendant={id + active.index}
        testID={testID}
        tabIndex={disabled ? -1 : 0}
        outlineStyle="focus-visible:solid"
        outlineWidth="focus-visible:2px"
        outlineColor="focus-visible:outline-color"
        onKeyDown={(e) => {
          if (disabled) return
          switch (e.key) {
            case 'ArrowUp':
              active.move(-1)
              break
            case 'ArrowDown':
              active.move(1)
              break
            case 'PageUp':
              active.chunk(-1)
              break
            case 'PageDown':
              active.chunk(1)
              break
            case 'Home':
              active.first()
              break
            case 'End':
              active.last()
              break
            case 'Enter':
            case ' ':
              if (active.id) onValueChange(active.id)
              break
            default:
              if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return
              active.activate(findPrefix(options, active.index + 1, e.key, locale))
          }
          e.preventDefault()
        }}
      >
        <ScrollView {...scrollProps} nestedScrollEnabled>
          {rows.map(({ index, gap, onLayout }) => {
            const item = options[index]
            return (
              <Fragment key={item.value}>
                {gap > 0 && <View height={gap} />}
                <View onLayout={onLayout}>
                  <PresentationButton
                    id={id + index}
                    testID={item.testID}
                    role="option"
                    aria-selected={value === item.value}
                    aria-posinset={index + 1}
                    aria-setsize={options.length}
                    tabIndex={-1}
                    disabled={disabled || item.disabled}
                    opacity={item.disabled ? 0.5 : 1}
                    borderWidth={1}
                    borderColor={index === active.index ? 'outline-color' : 'transparent'}
                    backgroundColor={
                      value === item.value
                        ? 'color/15'
                        : 'background hover:background-hover'
                    }
                    onPress={() => {
                      active.activate(index)
                      onValueChange(item.value)
                    }}
                  >
                    <Text {...type.text} color="color">
                      {item.label}
                    </Text>
                  </PresentationButton>
                </View>
              </Fragment>
            )
          })}
          {tail > 0 && <View height={tail} />}
        </ScrollView>
      </View>
      {options.length > 50 && (
        <View flexDirection="row" flexWrap="wrap" justifyContent="space-between">
          <PresentationButton
            disabled={disabled || active.index <= 0}
            onPress={() => active.chunk(-1)}
          >
            <Text color="color">{previous + ' ' + page}</Text>
          </PresentationButton>
          <PresentationButton
            disabled={disabled || active.index >= options.length - 1}
            onPress={() => active.chunk(1)}
          >
            <Text color="color">{next + ' ' + page}</Text>
          </PresentationButton>
        </View>
      )}
    </View>
  )
}
