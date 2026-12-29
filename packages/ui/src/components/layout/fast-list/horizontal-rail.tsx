import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostButton = htmlTemplates.button.type
const HostDiv = htmlTemplates.div.type
const HostStyle = htmlTemplates.style.type

import type { ScrollHost } from './fast-list.types'
import type { FastListProps } from './fast-list.shared'
import { useComposedRefs } from '../../../runtime/refs'
import { useTheme } from '../../../styling/theme/useTheme'
import {
  cloneElement,
  useLayoutEffect,
  useState,
  type ReactElement,
  type Ref,
} from 'react'
import { observeRail, scrollRail } from '../../../runtime/ports/rail'
import { prefersReducedMotion } from '../../../runtime/ports/reduced-motion'

type ScrollRef = Ref<ScrollHost>

const rules = `
.thestral-rail { position: relative; min-width: 0; }
.thestral-rail-control, .thestral-rail-actions { display: none; }
@media (min-width: 768px) and (any-pointer: fine) {
  .thestral-rail { --fade-start: black; --fade-end: black; --angle: 90deg; }
  .thestral-rail[dir="rtl"] { --angle: 270deg; }
  .thestral-rail[data-previous="true"] { --fade-start: transparent; }
  .thestral-rail[data-next="true"] { --fade-end: transparent; }
  .thestral-rail > :first-child {
    mask-image: linear-gradient(var(--angle), var(--fade-start), black 26px, black calc(100% - 26px), var(--fade-end));
  }
  .thestral-rail-control {
    display: grid; place-items: center; position: absolute; top: 50%; transform: translateY(-50%);
    width: 36px; height: 36px; border-radius: 50%; border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
    box-shadow: 0 2px 8px #0003; cursor: pointer; opacity: 0; pointer-events: none;
  }
  .thestral-rail-control[data-step="previous"] { inset-inline-start: 6px; }
  .thestral-rail-control[data-step="next"] { inset-inline-end: 6px; }
  .thestral-rail:is(:hover, :focus-within) > .thestral-rail-control[aria-disabled="false"],
  .thestral-rail-control:focus-visible { opacity: 1; pointer-events: auto; }
  .thestral-rail:is([data-previous="true"], [data-next="true"]) > .thestral-rail-actions {
    display: flex; gap: 8px; justify-content: flex-end; padding-block: 4px;
  }
  .thestral-rail-actions > .thestral-rail-control {
    position: static; transform: none; opacity: 1; pointer-events: auto;
  }
  .thestral-rail-actions > .thestral-rail-control[aria-disabled="true"] {
    opacity: 0.45; pointer-events: none;
  }
  .thestral-rail-control:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
  .thestral-rail-control::after {
    content: ''; width: 8px; height: 8px; border-block-start: 2px solid; border-inline-end: 2px solid;
    transform: rotate(45deg);
  }
  .thestral-rail-control[data-step="previous"]::after { transform: rotate(225deg); }
  [dir="rtl"] > .thestral-rail-control::after,
  [dir="rtl"] > .thestral-rail-actions > .thestral-rail-control::after { transform: rotate(-45deg); }
  [dir="rtl"] > .thestral-rail-control[data-step="previous"]::after,
  [dir="rtl"] > .thestral-rail-actions > .thestral-rail-control[data-step="previous"]::after { transform: rotate(135deg); }
}
`

export function HorizontalRail({
  children,
  controls,
  direction,
}: {
  children: ReactElement<{ refScrollView?: ScrollRef }>
  controls: NonNullable<FastListProps<unknown>['scrollControls']>
  direction: 'ltr' | 'rtl'
}) {
  const theme = useTheme()
  const [host, setHost] = useState<ScrollHost | null>(null)
  const ref = useComposedRefs(children.props.refScrollView, setHost)
  const node = host && ('getScrollableNode' in host ? host.getScrollableNode() : host)
  const [edges, setEdges] = useState({ previous: false, next: false })

  useLayoutEffect(() => {
    if (!node) return
    return observeRail(node, (position, range) => {
      const previous = position > 1
      const next = position < range - 1
      setEdges((old) =>
        old.previous === previous && old.next === next ? old : { previous, next }
      )
    })
  }, [node, direction])

  function page(step: 'previous' | 'next') {
    if (!node || !edges[step]) return
    const sign = (step === 'next') === (direction === 'ltr') ? 1 : -1
    scrollRail(node, sign * 0.85, prefersReducedMotion(node))
  }

  const pageButtons = (['previous', 'next'] as const).map((step) => (
    <HostButton
      key={step}
      type="button"
      className="thestral-rail-control"
      data-step={step}
      aria-label={step === 'previous' ? controls.previousLabel : controls.nextLabel}
      aria-disabled={!edges[step]}
      tabIndex={edges[step] ? 0 : -1}
      style={{
        backgroundColor: theme.background?.get(),
        color: theme.color?.get(),
      }}
      onClick={() => page(step)}
    />
  ))

  return (
    <>
      <HostStyle href="thestral-horizontal-rail" precedence="components">
        {rules}
      </HostStyle>
      <HostDiv
        className="thestral-rail"
        dir={direction}
        data-previous={edges.previous}
        data-next={edges.next}
      >
        {cloneElement(children, { refScrollView: ref })}
        {controls.placement === 'below' ? (
          <HostDiv className="thestral-rail-actions">{pageButtons}</HostDiv>
        ) : (
          pageButtons
        )}
      </HostDiv>
    </>
  )
}
