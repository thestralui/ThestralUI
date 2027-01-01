import type { BreadcrumbItem } from './breadcrumbs.types.js';
export declare function destinationProps({ href, onPress }: BreadcrumbItem, menu?: boolean): {
    render: 'button';
    type: 'button';
    onPress: (() => void) | undefined;
    href?: undefined;
} | {
    type?: undefined;
    render: 'a';
    href: string | undefined;
    onPress: (() => void) | undefined;
};
//# sourceMappingURL=destination.d.ts.map