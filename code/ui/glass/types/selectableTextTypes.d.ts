import type { GetProps, Text } from '@thestralui/core';
export type SelectableTextProps = Omit<GetProps<typeof Text>, 'children' | 'render'> & {
    children: string;
};
//# sourceMappingURL=selectableTextTypes.d.ts.map