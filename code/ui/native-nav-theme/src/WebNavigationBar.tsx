import { navSpace } from './navigationMetrics'
import { useTypography } from '@thestralui/web/typography'
import { contentColumnStyle } from '@thestralui/stacks'
import { useContext } from 'react'
import { createPortal } from 'react-dom'
import { useWindowDimensions } from './navigationPrimitives'
import { RegisterToolbarHost, ToolbarHost } from './screenLayout'
import {
  DrawnNavigationBar,
  DrawnNavigationToolbar,
  ToolbarGroups,
} from './stackFallback'
import type { NavigationBarProps, NavigationToolbarProps } from './stackTypes'

import { wideNavigationWidth } from './navigationLayout'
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
      toolbarSlot={
        wide && register && <div ref={register} style={{ display: 'contents' }} />
      }
    />
  )
}

export function WebNavigationToolbar(props: NavigationToolbarProps) {
  const host = useContext(ToolbarHost)
  if (!host) return <DrawnNavigationToolbar {...props} />
  if (props.hidden) return null
  return createPortal(
    <div
      role="toolbar"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: navSpace.two,
      }}
    >
      <ToolbarGroups groups={props.groups} />
    </div>,
    host
  )
}
