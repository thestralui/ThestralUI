'use client'

// Styled Accordion = the unstyled @thestralui/ui Accordion behavior + the default
// v2-look skin on its Trigger and Content (theme background, padding, cursor,
// and hover/focus/press color styling). The behavior frames keep only the
// Collapsible trigger/content behavior. Single skin definition; the shadcn
// registry item is generated from this file.
import { Accordion as UiAccordion, withAccordionTriggerSkin } from './index'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { styled } from '../../../styling/styled'
import { type ThestralUIElement } from '../../../styling/types/types'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import type * as React from 'react'

const DrawnAccordionTrigger = styled(UiAccordion.Trigger, {
  displayName: 'AccordionTrigger',
  cursor: 'pointer',
  width: '100%',
  backgroundColor:
    'background hover:background-hover press:background-press focus:background-focus',
  padding: '4',
})

export const AccordionTrigger =
  process.env.THESTRALUI_TARGET === 'native'
    ? withAccordionTriggerSkin(DrawnAccordionTrigger)
    : DrawnAccordionTrigger

export const AccordionContent = styled(UiAccordion.Content, {
  displayName: 'AccordionContent',
  padding: '4',
  backgroundColor: 'background',
})

// see Dialog.tsx: withStaticProperties assigns in place, so composing onto
// UiAccordion would rewrite @thestralui/ui's own Accordion.Trigger/.Content for every
// consumer of the unstyled package.
const AccordionRoot = createRefComponent<
  ThestralUIElement,
  React.ComponentProps<typeof UiAccordion>
>(function Accordion(props, ref) {
  return <UiAccordion {...props} ref={ref} />
})

export const Accordion = withStaticProperties(AccordionRoot, {
  Header: UiAccordion.Header,
  Item: UiAccordion.Item,
  HeightAnimator: UiAccordion.HeightAnimator,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
})
