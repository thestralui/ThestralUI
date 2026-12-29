import {
  AdaptPortalContents,
  ProvideAdaptContext,
  useAdaptContext,
  useAdaptIsActive,
} from '../../../behaviors/layering/adapt/Adapt'
import { ScrollView } from '../../layout/scroll-view'
import { isTeleportEnabled } from '../../../behaviors/layering/portal/constants'
import { splitStyleProps } from '../../../styling/splitStyleProps'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { Theme } from '../../../styling/theme/Theme'
import { useThemeName } from '../../../styling/theme/useThemeName'
import { View } from '../../../styling/types/native-view'

import { VIEWPORT_NAME } from './select.constants'
import {
  ForwardSelectContext,
  useSelectContext,
  useSelectItemParentContext,
} from './select.context'
import type { SelectViewportExtraProps, SelectViewportProps } from './select.types'

export const SelectViewportFrame = styled(View, {
  displayName: VIEWPORT_NAME,
  position: 'relative',
})

export const SelectViewport = createSelectViewport()
function createSelectViewport() {
  const SelectViewport = createStyledHOC(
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
  return SelectViewport
}
