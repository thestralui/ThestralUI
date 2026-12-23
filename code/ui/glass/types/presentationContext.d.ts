import { type Context } from 'react';
import type { AlertRequest, PresentationActions } from './presentationTypes.js';
export declare const PresentationContext: Context<PresentationActions | null>;
export declare function checkDialog(request: AlertRequest): void;
export declare function useActionPresentation(): PresentationActions;
//# sourceMappingURL=presentationContext.d.ts.map