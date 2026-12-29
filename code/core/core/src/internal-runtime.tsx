/**
 * Private implementation boundary: what another style frontend package needs to
 * build components on the shared ThestralUI runtime, with the platform setup already
 * applied. Not public API — never reexport it from `@thestralui/core`, `thestralui`, or
 * `@thestralui/tailwind` roots.
 *
 * Reading a real binding from `./runtime` keeps the one platform setup module in
 * the built artifact. A bare side-effect import was pruned from ESM while CJS kept
 * it. `runtime.*` is also declared side-effectful so downstream bundlers retain it.
 * The binding stays private so this declaration entry does not pull the regular
 * provider/config type graph into another frontend.
 */
import { createThestralUI as platformSetup } from './runtime'

void platformSetup

export {
  getCurrentDocument,
  createFrontendHTML,
  createFrontendStyled,
  createFrontendViews,
  mergeFrontendCondition,
  plainValueToPayload,
  regularStyleFrontend,
} from '@thestralui/web/internal-runtime'
export type {
  FrontendComponent,
  FrontendHTMLTag,
  FrontendClassPlan,
  FrontendClassPlanEntry,
  FrontendClassSink,
  FrontendStaticConfig,
  StyleFrontend,
  StyleFrontendConfig,
} from '@thestralui/web/internal-runtime'
