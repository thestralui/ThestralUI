import type { SystemTextProps } from '../../overlays/menu/interaction-types.js';
export type SelectableTextProps = Omit<SystemTextProps, 'children' | 'render'> & {
    children: string;
};
//# sourceMappingURL=selectable-text.types.d.ts.map