import { navSpace } from '../navigation-stack/navigation-stack.model'
import { useTypography } from '../../../styling/typography/typographyContext'
import { contentColumnStyle } from '../../layout/stack'
import { useContext } from 'react'
import { createPortal } from '../../../runtime/overlay/renderer'
import { toolbarPortal, toolbarSlot } from '../../../runtime/ports/toolbar'
import { useWindowDimensions } from '../navigation-stack/navigation-primitives'
import { RegisterToolbarHost, ToolbarHost } from '../navigation-stack/screen-layout'
import {
  DrawnNavigationBar,
  DrawnNavigationToolbar,
  ToolbarGroups,
} from '../navigation-stack/stack-fallback'
import type {
  NavigationBarProps,
  NavigationToolbarProps,
} from '../navigation-stack/stack-types'

import { wideNavigationWidth } from '../navigation-stack/navigation-layout'
const column = {
  ...contentColumnStyle,
  paddingLeft: contentColumnStyle.paddingHorizontal,
  paddingRight: contentColumnStyle.paddingHorizontal,
}

export function WebNavigationBar(props: NavigationBarProps) {
  const preferredTitle = useTypography(props.largeTitle ? 'display' : 'title')
  const register = useContext(RegisterToolbarHost)
  const { width } = useWindowDimensions()
  const wide = width >= wideNavigationWidth
  return (
    <DrawnNavigationBar
      {...props}
      compactTitle={width < wideNavigationWidth && preferredTitle.size * 10 > width}
      columnStyle={wide ? column : undefined}
      toolbarSlot={wide && register && toolbarSlot(register)}
    />
  )
}

export function WebNavigationToolbar(props: NavigationToolbarProps) {
  const host = useContext(ToolbarHost)
  if (!host) return <DrawnNavigationToolbar {...props} />
  if (props.hidden) return null
  return toolbarPortal(
    createPortal,
    host,
    <ToolbarGroups groups={props.groups} />,
    navSpace.two
  )
}
