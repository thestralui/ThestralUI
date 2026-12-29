import type { StyleObject } from '@thestralui/core/style/to-css/types';
import { getRequestTags } from '@thestralui/web/server/node/request-store';
export declare function getStyleTags(styles: StyleObject[]): import("react").JSX.Element | undefined;
export declare function getCachedStyleTag(text: string, props: React.ComponentProps<'style'>, identifier?: string, cache?: ReturnType<typeof getRequestTags>): import("react").JSX.Element;
//# sourceMappingURL=style-tags.d.ts.map