import { type ReactNode } from 'react';
import type { WebViewProps, WebViewNavigationState } from './webViewTypes.js';
export type DocumentAction = 'back' | 'forward' | 'retry';
export declare function WebViewFrame({ children, height, testID, labels, loadingPlaceholder, state, navigate, onNavigationStateChange, }: Omit<WebViewProps, 'source'> & {
    state: WebViewNavigationState;
    navigate: (action: DocumentAction) => void;
    children: ReactNode;
}): import("react").JSX.Element;
//# sourceMappingURL=WebViewFrame.d.ts.map