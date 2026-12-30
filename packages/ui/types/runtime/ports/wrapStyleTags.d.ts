import type { JSX } from 'react';
import type { StyleObject } from '@thestralui/core/style/to-css/types';
export declare let getStyleTags: (styles: StyleObject[]) => JSX.Element | undefined;
export declare function bindWrapStyleTags(host: {
    getStyleTags: typeof getStyleTags;
}): void;
//# sourceMappingURL=wrapStyleTags.d.ts.map