import { type JSX } from 'react';
import type { FastListProps as ListProps } from './shared.js';
export type { FastListRef } from './listTypes.js';
export type FastListProps<Item> = Omit<ListProps<Item>, 'renderList'> & {
    renderList?: ListProps<Item>['renderList'];
};
export declare function FastList<Item>(props: FastListProps<Item>): JSX.Element;
//# sourceMappingURL=index.d.ts.map