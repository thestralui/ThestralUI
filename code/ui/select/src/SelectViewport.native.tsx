import {
  AdaptPortalContents,
  ProvideAdaptContext,
  useAdaptContext,
  useAdaptIsActive,
} from '@thestralui/adapt'
import { ScrollView } from '@thestralui/scroll-view'
import { isTeleportEnabled } from '@thestralui/portal'
import {
  splitStyleProps,
  createStyledHOC,
  styled,
  Theme,
  useThemeName,
  View,
} from '@thestralui/core'

import { VIEWPORT_NAME } from './constants'
import {
  ForwardSelectContext,
  useSelectContext,
  useSelectItemParentContext,
} from './context'
import type { SelectViewportExtraProps, SelectViewportProps } from './types'

export const SelectViewportFrame = styled(View, {
  displayName: VIEWPORT_NAME,
  position: 'relative',
})

export const SelectViewport = createStyledHOC(
  SelectViewportFrame,
  function SelectViewport(propsIn: SelectViewportExtraProps, forwardedRef) {
    const props: SelectViewportProps = propsIn
    const { scope, children, disableScroll, ...viewportProps } = props
    const context = useSelectContext(scope)
    const itemParentContext = useSelectItemParentContext(scope)
    const themeName = useThemeName()
    const adaptContext = useAdaptContext(context.adaptScope)
    const isAdapted = useAdaptIsActive(context.adaptScope)

    // Adapted options live on the sheet surface, not the floating card.
    const frameProps = isAdapted ? splitStyleProps(viewportProps)[1] : viewportProps
    if (isAdapted) {
      delete frameProps.style
      delete frameProps.className
    }
    const contents = (
      <Theme name={themeName}>
        <ForwardSelectContext itemContext={itemParentContext} context={context}>
          <ProvideAdaptContext {...adaptContext}>
            <SelectViewportFrame
              direction={context.dir}
              {...frameProps}
              {...(isAdapted && { flexShrink: 1, minHeight: 0 })}
              ref={forwardedRef}
            >
              {isAdapted && !disableScroll ? (
                <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  {children}
                </ScrollView>
              ) : (
                children
              )}
            </SelectViewportFrame>
          </ProvideAdaptContext>
        </ForwardSelectContext>
      </Theme>
    )

    if (!context.open && (!isAdapted || adaptContext.targetFullyHidden)) {
      if (context.lazyMount && context.renderValue) return null
      return <SelectViewportFrame display="none">{contents}</SelectViewportFrame>
    }

    return isAdapted ? (
      // A Teleport host in a sheet scroll view has no intrinsic height. Its
      // options paint outside the hit area. Publish the viewport into the live
      // slot so Yoga measures it there, with the Select providers restored above.
      <ProvideAdaptContext
        {...adaptContext}
        portalName={isTeleportEnabled() ? undefined : adaptContext.portalName}
      >
        <AdaptPortalContents scope={context.adaptScope}>{contents}</AdaptPortalContents>
      </ProvideAdaptContext>
    ) : (
      contents
    )
  }
)

SelectViewport.displayName = VIEWPORT_NAME
