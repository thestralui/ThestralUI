import { webPressTarget as pressTarget } from '../helpers/webPressTarget'
import { htmlResetCSS } from './htmlReset'

// Static browser rules, independent of the installed tokens, themes and
// generated atomic styles. Keep the prefix lookup at the point of use.
export function getBaseCSS() {
  // notes:
  // @scope (.is_Text) to (.is_View) - inherit text styles in nested Text without View boundary
  // display: inline breaks css transform styles

  // !important or else random css easily overrides, the prop is absolute (local-first styling)
  const hideScrollBarsCSS = `._hsb-x::-webkit-scrollbar:horizontal { display: none !important; }
._hsb-y::-webkit-scrollbar:vertical { display: none !important; }
._hsb-x._hsb-y { scrollbar-width: none !important; }`
  // A box-only boundary blocks every hit below it, including descendants
  // that establish a new pointer policy or explicitly opt into hit testing.
  const pointerEventsCSS = `:is(._pe-boxonly, [data-t-pointer-events="box-only"]) * {pointer-events:none!important;}
:where(._pe-boxnone, [data-t-pointer-events="box-none"])>* {pointer-events:auto;}`

  const webTargetSize = 24
  const enabledTarget = `${pressTarget}:not(:disabled,[aria-disabled=true])`
  const inlineLink = '.is_Text a[href]'
  const editable = ':is(input,textarea,[contenteditable]:not([contenteditable=false]))'
  const hoveredTarget = `:where(${enabledTarget}:hover:not(:has(${pressTarget}:hover)))`
  const activeTarget = `:where(${enabledTarget}:active:not(:has(${pressTarget}:active)))`
  return `._ovs-contain {overscroll-behavior:contain;}
:where(.t_dark) { color-scheme: dark; }
:where(.t_light) { color-scheme: light; }
@media (prefers-reduced-motion: reduce) {
  :where(.is_View, .is_Text, .is_DOM) { transition-duration: 0s !important; transition-delay: 0s !important; }
}
.t_unmounted .is_View, .t_unmounted .is_Text, .t_unmounted .is_DOM { transition: none !important; }
:where(.is_View) { display: flex; align-items: stretch; flex-direction: column; flex-basis: auto; box-sizing: border-box; min-height: 0; min-width: 0; flex-shrink: 0; }
:where(.is_Text) { display: inline; min-width: 0; box-sizing: border-box; word-wrap: break-word; white-space: pre-wrap; margin: 0; }
${htmlResetCSS}
@scope (.is_Text) to (.is_View) { :where(.is_Text) { white-space: inherit; word-wrap: inherit; } }
@layer thestralui {
:where(.t_sub_theme) { color: var(--${process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''}color); }
${pressTarget} { position: relative; isolation: isolate; }
:where(${pressTarget}:not(${editable})) { -webkit-user-select: none; user-select: none; }
:where(${pressTarget} ${editable}, ${inlineLink}) { -webkit-user-select: text; user-select: text; }

@media (hover: hover) {
  ${hoveredTarget} { opacity: .88; }
  ${activeTarget}:where(:hover), :where(${enabledTarget}[data-press-key]) { opacity: .72; }
}
@media (hover: none) {
  ${activeTarget}, :where(${enabledTarget}[data-press-key]) { opacity: .72; }
}
:where(${enabledTarget}):where(:focus-visible) { outline: 2px solid currentColor; }
:where(${pressTarget},input.is_View,textarea.is_View):where(:focus-visible) { outline-offset: -2px; }
:where(${pressTarget},.t_image_target):not(:where(${inlineLink}))::before { content: ''; position: absolute; inset: min(0px, calc(50% - ${webTargetSize / 2}px)); z-index: -1; }
@media (forced-colors: active) {
  :where(${pressTarget}):is([role=checkbox],[role=radio]):is([aria-checked=true],[aria-checked=mixed]), [data-slider-fill] { forced-color-adjust: none; background-color: Highlight !important; color: HighlightText !important; }
  [data-progress-track], [data-progress-fill] { forced-color-adjust: none; }
  [data-progress-track] { background-color: Canvas !important; outline: 1px solid CanvasText; outline-offset: -1px; }
  [data-progress-fill] { background-color: Highlight !important; }
  [data-slider-track] { forced-color-adjust: none; background-color: CanvasText !important; }
  :where(img${pressTarget}):where([aria-selected=true],[aria-pressed=true]) { outline: 2px solid Highlight; outline-offset: -3px; }
  :where(${pressTarget}):where([aria-selected=true],[aria-pressed=true])::after { content: ''; position: absolute; inset: 3px; border: 2px solid Highlight; border-radius: inherit; pointer-events: none; }
}
@media print {
  [data-progress-track], [data-progress-fill] { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  [data-progress-track] { background-color: #ddd !important; }
  [data-progress-fill] { background-color: #222 !important; }
}
}
._dsp_contents {display:contents;}
._no_backdrop::backdrop {display: none;}
${pointerEventsCSS}
${hideScrollBarsCSS}`
}
