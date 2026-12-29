import type { SystemTextProps } from './interactionTypes.js';
export type SelectableTextProps = Omit<SystemTextProps, 'children' | 'render'> & {
    children: string;
};
//# sourceMappingURL=selectableTextTypes.d.ts.map