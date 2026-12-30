export type { GrammarSourceConfig } from '../runtime/grammar.js';
import type { FrontendStaticConfig, StyleFrontend } from '@thestralui/contracts/styling/syntax';
export type { StyleFrontendConfig, FrontendStaticConfig, FrontendStaticConfigNormalization, FrontendClassPlanEntry, FrontendClassPlan, FrontendClassSink, StyleFrontend, } from '@thestralui/contracts/styling/syntax';
import type { FunctionComponent } from 'react';
/**
 * What the internal View/Text factory and a frontend-bound `styled()` hand back: an
 * opaque component object carrying its static config. Deliberately not core's
 * `ThestralUIComponent`, so a frontend's declarations never gain the regular style prop
 * graph. The frontend re-types it with its own public props.
 */
export type FrontendComponent = FunctionComponent<any> & {
    staticConfig: FrontendStaticConfig;
};
export { mergeFrontendCondition } from '@thestralui/core/style/resolve/conditions';
/**
 * The regular ThestralUI frontend: props are already the renderer's input shape, so
 * preprocessing is identity and costs one property read plus one call.
 */
export declare const regularStyleFrontend: StyleFrontend;
//# sourceMappingURL=styleFrontend.d.ts.map