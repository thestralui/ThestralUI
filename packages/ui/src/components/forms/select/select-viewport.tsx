import { createFrontendViews } from '../../../runtime/ports/frontend'
import { selectLabelledBy, focusActiveOption } from '../../../runtime/ports/select-events'
import { isWeb } from './select.constants'
import {
  AdaptPortalContents,
  useAdaptIsActive,
} from '../../../behaviors/layering/adapt/Adapt'
import { AnimatePresence } from '../../../behaviors/presence/AnimatePresence'
import { useComposedRefs } from '../../../runtime/refs'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { splitStyleProps } from '../../../styling/splitStyleProps'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import * as React from 'react'
import { VIEWPORT_NAME } from './select.constants'
import { useSelectContext, useSelectItemParentContext } from './select.context'
import type { SelectViewportExtraProps, SelectViewportProps } from './select.types'
import { getSelectListboxProps } from './selection-controller'

/* -------------------------------------------------------------------------------------------------
 * SelectViewport
 * -----------------------------------------------------------------------------------------------*/

export const SelectViewportFrame = styled(View, {
  displayName: VIEWPORT_NAME,
  position: 'relative',
})

// the viewport's styles dress the floating list (a capped height, a card
// background, border and shadow). in a sheet the sheet is the surface, so only
// the element props carry over and the items fill the sheet. a styled() skin
// hands its styles to this HOC as class names (web) or a style (native)
const getSheetFrameProps = (props: Record<string, any>) => {
  const rest = { ...props }
  delete rest.className
  delete rest.style
  delete rest['data-thestralui-hoc-class']
  return splitStyleProps(rest)[1]
}

export const SelectViewport = createStyledHOC(
  SelectViewportFrame,
  function SelectViewport(propsIn: SelectViewportExtraProps, forwardedRef) {
    // Legacy callers may still pass size. Keep it off the DOM listbox.
    const props: SelectViewportProps & { size?: unknown } = propsIn
    const { scope, children, disableScroll, ...viewportProps } = props
    delete viewportProps.size
    const context = useSelectContext(scope)
    const itemContext = useSelectItemParentContext(scope)
    const isAdapted = useAdaptIsActive(context.adaptScope)
    const generatedId = React.useId()
    const listboxId = viewportProps.id || generatedId
    const { onSheetViewportIdChange } = context
    useIsomorphicLayoutEffect(() => {
      if (itemContext.shouldRenderWebNative) return
      onSheetViewportIdChange?.(listboxId)
      return () => onSheetViewportIdChange?.(undefined)
    }, [itemContext.shouldRenderWebNative, listboxId, onSheetViewportIdChange])
    // aria-labelledby does not follow a second aria-labelledby. Share
    // the trigger's text reference directly, even in an adapted sheet.
    const [labelledBy, setLabelledBy] = React.useState<string>()
    useIsomorphicLayoutEffect(() => {
      if (!context.open || itemContext.shouldRenderWebNative) return
      setLabelledBy(
        selectLabelledBy(context.floatingContext?.refs.reference.current, itemContext.id)
      )
    })
    const listboxLabel =
      viewportProps['aria-label'] ||
      viewportProps.accessibilityLabel ||
      viewportProps.accessibilityLabelledBy
        ? undefined
        : labelledBy
    const viewportRef = React.useRef<any>(null)
    const registeredItemCount = itemContext.registry.getItems().length

    // lazy mount keeps the items out of the tree until the first open, but it
    // has to happen in the render that opens, not in an effect after it: mounting
    // a frame later paints an empty popover, then floating-ui positions that empty
    // box and has to jump once the real height arrives. once mounted it stays.
    const hasOpenedRef = React.useRef(!context.lazyMount)
    if (context.open) hasOpenedRef.current = true
    const lazyMounted = hasOpenedRef.current

    React.useEffect(() => {
      if (!isAdapted || !context.open) return
      const frame = createFrontendViews('host').requestFrame(() => {
        const index =
          context.activeIndexRef.current ?? itemContext.registry.firstEnabledIndex()
        focusActiveOption(
          viewportRef.current,
          index >= 0 ? itemContext.listRef?.current[index] : null
        )
      })
      return () => createFrontendViews('host').cancelFrame(frame)
    }, [
      context.open,
      context.activeIndexRef,
      isAdapted,
      itemContext.listRef,
      itemContext.registry,
      registeredItemCount,
    ])

    const composedRefs = useComposedRefs(
      forwardedRef,
      viewportRef,
      context.floatingContext?.refs.setFloating as any
    )

    useIsomorphicLayoutEffect(() => {
      if (context.update) {
        context.update()
      }
    }, [isAdapted])

    // items register in layout effects, so the inner middleware can only position
    // against the selected one once the registry has settled
    React.useEffect(() => {
      if (context.lazyMount && context.open && context.update) {
        const frame = createFrontendViews('host').requestFrame(context.update)
        return () => createFrontendViews('host').cancelFrame(frame)
      }
    }, [context.lazyMount, context.open, context.update, registeredItemCount])

    if (itemContext.shouldRenderWebNative) {
      return <>{children}</>
    }

    if (isAdapted) {
      return (
        <AdaptPortalContents scope={context.adaptScope}>
          <SelectViewportFrame
            dir={context.dir}
            aria-labelledby={listboxLabel}
            {...getSheetFrameProps(viewportProps)}
            id={listboxId}
            {...(getSelectListboxProps(itemContext.mode) as any)}
            data-select-viewport=""
            ref={composedRefs}
          >
            {lazyMounted ? children : null}
          </SelectViewportFrame>
        </AdaptPortalContents>
      )
    }

    if (!context.interactions) {
      return null
    }

    const floatingProps = context.interactions.getFloatingProps()

    // FloatingFocusManager removed — SelectContent already wraps with FocusScope
    // that handles focus trapping and auto-focus
    return (
      <>
        {!disableScroll && <style>{selectViewportCSS}</style>}
        {/* every styled item reads the presence context, and the default
            (layout-affecting) presence hands out a new context per render, so
            each viewport render would re-render the whole list */}
        <AnimatePresence presenceAffectsLayout={false}>
          {context.open ? (
            <SelectViewportFrame
              dir={context.dir}
              key="select-viewport"
              data-select-viewport=""
              data-state="open"
              maxWidth="100%"
              aria-labelledby={listboxLabel}
              {...viewportProps}
              id={listboxId}
              {...context.floatingPosition}
              outlineWidth={0}
              {...floatingProps}
              {...getSelectListboxProps(itemContext.mode)}
              overflowY={disableScroll ? undefined : 'auto'}
              ref={composedRefs}
            >
              {children}
            </SelectViewportFrame>
          ) : null}
        </AnimatePresence>

        {/* keep in dom to allow for portal to the trigger when renderValue isn't provided */}
        {/* when lazyMount is enabled and renderValue is provided, skip this entirely for performance */}
        {!context.open && !(context.lazyMount && context.renderValue) && lazyMounted && (
          <div style={{ display: 'none' }}>{children}</div>
        )}
      </>
    )
  },
  // Web select/optgroup/option elements cannot contain Theme host spans.
  // The drawn frame receives the original theme prop directly.
  { disableTheme: isWeb }
)

const selectViewportCSS = `
[data-select-viewport] {
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: none;
}

[data-select-viewport]::-webkit-scrollbar{
  display:none
}
`
