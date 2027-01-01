import { htmlTemplates } from '../../../styling/html/htmlHosts'

import { ControlSymbol } from '../../media/icon/control-symbol'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { SizableText, type SizableTextProps } from '../../typography/text'
import { useDirection } from '../../../hooks/use-direction'
import { ActionText, currentText, separatorSize } from './action-text'
import { SymbolSlot } from './symbol-slot'
import type { ComponentType } from 'react'
import type { BreadcrumbItem, BreadcrumbsProps, OverflowProps } from './breadcrumbs.types'

const Frame = styled(View, {
  displayName: 'Breadcrumbs',
  render: htmlTemplates.nav.type,
  // A nested theme can reverse the ink on a transparent trail. Use only
  // enough of its own surface for the labels to contrast in either scheme.
  backgroundColor: 'background/61 dark:background/47',
})
const List = styled(View, {
  render: htmlTemplates.ol.type,
  flexDirection: 'row',
  alignItems: 'center',
  flexWrap: 'wrap',
  margin: 0,
  padding: 0,
  gap: '2',
})
const Item = styled(View, {
  render: htmlTemplates.li.type,
  flexDirection: 'row',
  alignItems: 'center',
  gap: '2',
  maxWidth: '100%',
})
const LinkText = styled(ActionText, {
  color: 'color',
  textDecorationLine: 'underline',
})

export function createBreadcrumbs(
  Overflow: ComponentType<OverflowProps>,
  destinationProps: (item: BreadcrumbItem) => SizableTextProps
) {
  return createStyledHOC(
    Frame,
    (
      {
        items,
        maxItems = 5,
        size = true,
        dir,
        accessibilityLabel,
        overflowLabel,
        ...props
      }: BreadcrumbsProps,
      ref
    ) => {
      const direction = useDirection(dir)
      const messages = useMessages()
      if (!items.length) return null
      const label =
        props['aria-label'] ?? accessibilityLabel ?? messages['breadcrumbs.label']
      const limit = Number.isNaN(maxItems) ? 5 : Math.max(3, Math.floor(maxItems))
      const firstTrailing = items.length > limit ? items.length - limit + 2 : 1
      const chevron = (
        <ControlSymbol
          name={direction === 'rtl' ? 'left' : 'right'}
          size={separatorSize}
          color={isWeb ? 'placeholder-color' : 'color'}
        />
      )
      const separator = isWeb ? (
        <SymbolSlot kind="separator" size={size}>
          {chevron}
        </SymbolSlot>
      ) : (
        chevron
      )

      const renderItem = (item: BreadcrumbItem, index: number) => {
        const current = index === items.length - 1
        const accessibleName = isWeb
          ? { 'aria-label': item.accessibilityLabel }
          : { accessibilityLabel: item.accessibilityLabel }
        return (
          <Item key={index} role="listitem">
            {index > 0 && separator}
            {!current &&
            (item.href !== undefined || item.onPress || (isWeb && item.render)) ? (
              <LinkText size={size} {...destinationProps(item)} {...accessibleName}>
                {item.label}
              </LinkText>
            ) : (
              <SizableText
                size={size}
                {...accessibleName}
                {...(current && currentText)}
                {...(current &&
                  (isWeb
                    ? { 'aria-current': 'page' as const }
                    : {
                        accessible: true,
                        accessibilityRole: 'text' as const,
                        accessibilityState: { selected: true },
                      }))}
              >
                {item.label}
              </SizableText>
            )}
          </Item>
        )
      }

      return (
        <Frame
          {...props}
          ref={ref}
          {...(isWeb
            ? { dir: direction, 'aria-label': label }
            : {
                direction,
                role: 'navigation' as const,
                accessibilityLabel: label,
                accessible: false,
              })}
        >
          <List role="list">
            {renderItem(items[0], 0)}
            {firstTrailing > 1 && (
              <Item role="listitem">
                {separator}
                <Overflow
                  label={overflowLabel ?? messages['breadcrumbs.overflow']}
                  items={items.slice(1, firstTrailing)}
                  size={size}
                  dir={direction}
                />
              </Item>
            )}
            {items
              .slice(firstTrailing)
              .map((item, index) => renderItem(item, firstTrailing + index))}
          </List>
        </Frame>
      )
    }
  )
}
