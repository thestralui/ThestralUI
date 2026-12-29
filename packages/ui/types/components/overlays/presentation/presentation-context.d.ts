import { type Context } from 'react';
import type { AlertRequest, PresentationActions } from './presentation-types.js';
export declare function getPresentationContext(): Context<PresentationActions | null>;
export declare function checkDialog(request: AlertRequest): void;
export declare function useActionPresentation(): PresentationActions;
//# sourceMappingURL=presentation-context.d.ts.map