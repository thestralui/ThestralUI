'use client'

import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { Popover as UiPopover, usePopoverContext, type PopoverProps } from './index'
import * as React from 'react'

const DrawnPopoverContent = styled(UiPopover.Content, {
  displayName: 'PopoverContent',
  padding: '4',
  borderRadius: '4',
  backgroundColor: 'background',
  alignItems: process.env.THESTRALUI_TARGET === 'native' ? 'stretch' : 'center',
})

export const PopoverContent = createStyledHOC(
  UiPopover.Content,
  function PopoverContent(props, ref) {
    const { native } = usePopoverContext(props.scope)
    const Content = native ? UiPopover.Content : DrawnPopoverContent
    return <Content {...props} ref={ref} />
  },
  { displayName: 'PopoverContent', staticConfig: { memo: true } }
)

export const PopoverArrow = styled(UiPopover.Arrow, {
  displayName: 'PopoverArrow',
  backgroundColor: 'background',
  borderColor: 'border-color',
})

const PopoverRoot = createRefComponent<
  React.ComponentRef<typeof UiPopover>,
  PopoverProps
>(function Popover(props, ref) {
  return <UiPopover {...props} ref={ref} />
})

// keep the ref-handle type on the same name so `useRef<Popover>` still works
export type Popover = UiPopover

export const Popover = withStaticProperties(PopoverRoot, {
  Anchor: UiPopover.Anchor,
  Arrow: PopoverArrow,
  Trigger: UiPopover.Trigger,
  Content: PopoverContent,
  Close: UiPopover.Close,
  Adapt: UiPopover.Adapt,
  ScrollView: UiPopover.ScrollView,
  FocusScope: UiPopover.FocusScope,
})
