'use client'

import { pageLanguage } from '../../../runtime/ports/input-controls'

import { ControlSymbol } from '../../media/icon/control-symbol'
import { formatControlMessage } from '@thestralui/core/messages'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { html } from '../../../styling/html/html'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { useDirection } from '../../../hooks/use-direction'
import type { FunctionComponent, JSX, ReactNode } from 'react'
import type { SystemPickerProps } from '../select/system-picker.types'

// The system controls share the same styled elements as their frame.
type ControlTag =
  | 'button'
  | 'div'
  | 'input'
  | 'label'
  | 'option'
  | 'select'
  | 'span'
  | 'strong'
type ControlData = {
  [key: `data-${string}`]: string | number | boolean | undefined
}
type ControlElements = {
  [K in ControlTag]: FunctionComponent<JSX.IntrinsicElements[K] & ControlData>
}
export const controlElements = html as ControlElements

const styles = `
.t-input-control { display:flex; align-items:center; flex-wrap:wrap; gap:.5em; min-width:0; max-width:100%; color:CanvasText; --control-line:color-mix(in srgb, CanvasText 32%, Canvas); --control-bg:color-mix(in srgb, CanvasText 6%, Canvas); }
.t-input-control :is(input,select,button) { box-sizing:border-box; max-width:100%; min-width:0; margin:0; font:inherit; color:inherit; accent-color:var(--accent,Highlight); cursor:pointer; }
/* Only exposed field edges and the empty rail need the stronger line. */
.t-input-control .field:not([size]),.t-input-control input[type=range] { --control-line:light-dark(color-mix(in srgb,CanvasText 43.2%,Canvas),color-mix(in srgb,CanvasText 36%,Canvas)); }
.t-input-control .field,.t-input-control button { min-height:2.5em; border-radius:.5em; border:1px solid var(--control-line); padding:.35em .7em; background:Canvas; }
.t-input-control select.field:not([size]) { appearance:menulist-button; min-height:max(2.75rem,2.5em); padding-inline:min(.7em,.5rem); text-overflow:ellipsis; }
.t-input-control .calendar,.t-input-control select.field[size] { color:var(--color,CanvasText); --control-bg:color-mix(in srgb,var(--color,CanvasText) 6%,var(--background,Canvas)); }
.t-input-control select.field[size] { width:100%; height:7.25em; padding:.3em; border:0; background:var(--control-bg); text-align:center; scrollbar-width:thin; }
.t-input-control select.field[size] option { padding:.46em .25em; border-radius:.45em; }
/* Native listboxes can paint the selection over a plain background color. */
.t-input-control select.field[size] option:checked { --selection:var(--accent-background,var(--accent,var(--color,Highlight))); background:linear-gradient(var(--selection),var(--selection)) var(--selection); color:var(--accent-color,var(--onAccent,var(--background,HighlightText))); }
.t-input-control .field:hover:enabled,.t-input-control button:hover:enabled { background:var(--control-bg); border-color:currentColor; }
.t-input-control :is(input,select,button):focus-visible,.t-input-control input:is([type=date],[type=time],[type=datetime-local]):focus,.t-input-control .segments label:has(input:focus-visible) { outline:2px solid var(--outline-color,Highlight); outline-offset:2px; }
.t-input-control :disabled,.t-input-control label:has(:disabled) { opacity:.55; cursor:default; }
.t-input-control .inline-options { display:flex; flex-direction:column; width:100%; min-width:0; }
.t-input-control .inline-options label { display:flex; align-items:center; gap:.65em; min-height:2.75rem; padding:.3em .45em; border-radius:.4em; cursor:pointer; }
.t-input-control .inline-options label:hover:has(:enabled) { background:var(--control-bg); }
.t-input-control .inline-options label:has(:focus-visible) { outline:2px solid var(--outline-color,currentColor); outline-offset:-2px; }
.t-input-control .inline-options input { flex:none; accent-color:var(--accent,currentColor); }
.t-input-control .segments { display:inline-flex; flex-wrap:wrap; gap:2px; padding:3px; margin:0; min-width:0; max-width:100%; border:1px solid var(--control-line); border-radius:.65em; background:var(--control-bg); }
.t-input-control .segments label { position:relative; isolation:isolate; box-sizing:border-box; display:grid; place-content:center; flex:1 1 auto; min-height:2rem; text-align:center; border-radius:.4em; padding:.25em .75em; cursor:pointer; overflow-wrap:anywhere; }
.t-input-control .segments label:has(:checked) { color:CanvasText; }
.t-input-control .segments label:has(:checked)::before { content:""; position:absolute; inset:0; z-index:-1; border-radius:inherit; background:light-dark(white,color-mix(in srgb,CanvasText 24%,Canvas)); box-shadow:0 1px 3px #0004,0 0 0 1px color-mix(in srgb,CanvasText 16%,transparent); transform-origin:top left; }
.t-input-control .segments label:hover:has(:enabled):not(:has(:checked)) { background:color-mix(in srgb,CanvasText 10%,Canvas); }
.t-input-control .segments.full-width { box-sizing:border-box; display:flex; width:100%; border-radius:2em; }
.t-input-control .segments.full-width label { flex:1 1 0; min-inline-size:min-content; max-inline-size:100%; overflow-wrap:break-word; border-radius:2em; }
.t-input-control .segments.full-width label:has(:checked) { color:Canvas; }
.t-input-control .segments.full-width label:has(:checked)::before { background:CanvasText; }
@media (max-width:47.99rem) { .t-input-control .segments label { min-height:1.75rem; } }
@media (prefers-reduced-motion:no-preference) { .t-input-control .segments label[data-from-segment]:has(:checked)::before { animation:t-input-segment-slide .16s ease-out; } }
@keyframes t-input-segment-slide { from { transform:translate(var(--segment-x),var(--segment-y)) scale(var(--segment-width),var(--segment-height)); } to { transform:none; } }
.t-input-control .segments input { position:absolute; width:100%; height:100%; inset:0; opacity:0; }
/* A one-pixel gap separates the thumb from the rail without darkening
   the thumb to three times the contrast of the rail against the page. */
.t-input-control input[type=range] { --range-thumb:var(--accent,#3192fc); --range-gap:0 0 0 1px var(--background,Canvas); appearance:none; border:0; width:min(100%,20rem); min-height:2.5em; background:linear-gradient(var(--control-line),var(--control-line)) center / 100% .25rem no-repeat; }
.t-input-control input[type=range]::-webkit-slider-thumb { border-radius:50%; box-shadow:var(--range-gap); }
.t-input-control input[type=range]:not([data-scheme=dark])::-webkit-slider-thumb { appearance:none; width:1rem; height:1rem; background:var(--range-thumb); }
.t-input-control input[type=range]::-moz-range-thumb { border-color:light-dark(#8a8a8a,#999); box-shadow:var(--range-gap); }
@media (forced-colors:active) { .t-input-control input[type=range] { forced-color-adjust:none; --control-line:CanvasText; --range-thumb:Highlight; --range-gap:0 0 0 1px Canvas; } .t-input-control input[type=range]::-moz-range-thumb { background:Highlight; border-color:Highlight; } }
.t-input-control input[type=color] { width:3.5em; height:2.5em; padding:.25em; }
.t-input-control .switch-target { display:inline-flex; align-items:center; min-height:2.75rem; min-width:2.75rem; cursor:pointer; }
/* The switch line also touches its tinted interior. Keep the blue fallback
   between the page and the white thumb when Highlight is translucent. */
.t-input-control .switch { --control-line:light-dark(color-mix(in srgb,CanvasText 46%,Canvas),color-mix(in srgb,CanvasText 39%,Canvas)); --switch-accent:light-dark(#3592f7,#466992); appearance:none; width:3rem; height:1.6875rem; border-radius:1rem; border:1px solid var(--control-line); background:var(--control-bg); display:grid; align-items:center; padding:0 .1875rem; }
.t-input-control .switch::after { content:''; border-radius:50%; width:1.1875rem; height:1.1875rem; background:CanvasText; }
.t-input-control .switch:checked { background-color:var(--accent,var(--switch-accent)); border-color:var(--accent,var(--switch-accent)); }
.t-input-control .switch:focus-visible { outline-color:var(--accent,var(--switch-accent)); }
.t-input-control .switch:checked::after { justify-self:end; background:var(--onAccent,white); }
.t-input-control .stepper { display:inline-flex; align-items:center; border:1px solid var(--control-line); border-radius:.55em; }
.t-input-control .stepper button { border:0; min-width:2.5em; }
.t-input-control .stepper [role=status] { min-width:2ch; padding:0 .3em; text-align:center; font-variant-numeric:tabular-nums; }
.t-input-control .calendar { display:grid; grid-template-columns:minmax(0,1fr); width:min(100%,23em); min-width:0; container-type:inline-size; gap:.3em; }
.t-input-control .month button { background:var(--background,Canvas); border-color:var(--border-color,var(--control-line)); }
.t-input-control .month { display:flex; align-items:center; justify-content:space-between; }
.t-input-control .days { display:grid; grid-template-columns:repeat(7,minmax(max-content,1fr)); overflow-x:auto; overscroll-behavior-inline:contain; text-align:center; font-variant-numeric:tabular-nums; column-gap:.25em; row-gap:2px; }
.t-input-control .weekday-narrow { display:none; }
.t-input-control .days button { min-height:2.3em; padding:.2em; border-color:transparent; background:transparent; }
@container (max-width:20em) {
  .t-input-control .weekday-short { display:none; }
  .t-input-control .weekday-narrow { display:inline; }
  .t-input-control .days { column-gap:0; }
  .t-input-control .days button { padding-inline:0; }
  .t-input-control .month button { padding-inline:.35em; }
  .t-input-control .month strong { min-width:0; overflow-wrap:anywhere; text-align:center; }
}
.t-input-control .days button[aria-pressed=true] { color:var(--accent-color,var(--onAccent,var(--background,HighlightText))); background-color:var(--accent-background,var(--accent,var(--color,Highlight))); }
@media (forced-colors:active) { .t-input-control .days button[aria-pressed=true],.t-input-control select.field[size] option:checked { color:HighlightText; background-image:none; background-color:Highlight; forced-color-adjust:none; } .t-input-control .switch::after { background:ButtonText; } .t-input-control .switch:checked { forced-color-adjust:none; background-color:Highlight; border-color:Highlight; } .t-input-control .switch:checked::after { background:HighlightText; } .t-input-control .switch:focus-visible { outline-color:Highlight; } .t-input-control .segments label:has(:checked) { outline:2px solid Highlight; } }
`

type FrameProps = Pick<SystemPickerProps, 'style' | 'direction' | 'typographyRole'> & {
  group?: JSX.IntrinsicElements['div']
  children: ReactNode | ((scheme: 'light' | 'dark' | undefined) => ReactNode)
}

export function Frame({ style, direction, children, typographyRole, group }: FrameProps) {
  const typography = useControlTypography(typographyRole)
  const scheme = useThemeScheme()
  const dir = useDirection(direction)
  return (
    <View style={style}>
      {getStyleTags([['', '', 'system-inputs', undefined, [styles]]])}
      <controlElements.div
        {...group}
        className="t-input-control"
        style={{ ...typography.style, colorScheme: scheme }}
        dir={dir}
      >
        {typeof children === 'function' ? children(scheme) : children}
      </controlElements.div>
    </View>
  )
}

export function common(props: { label: string; disabled?: boolean; testID?: string }) {
  return {
    'aria-label': props.label,
    disabled: props.disabled,
    'data-testid': props.testID,
  }
}

export function useCalendarSettings(direction?: 'ltr' | 'rtl'): {
  locale?: string
  direction: 'ltr' | 'rtl'
} {
  return { locale: pageLanguage(), direction: useDirection(direction) }
}

export function useStepperLabels(label: string) {
  const messages = useMessages()
  return {
    increase: formatControlMessage(messages['stepper.increase'], { label }),
    decrease: formatControlMessage(messages['stepper.decrease'], { label }),
  }
}

export function controlSymbol(name: 'left' | 'right' | 'minus' | 'plus') {
  return <ControlSymbol name={name} />
}
