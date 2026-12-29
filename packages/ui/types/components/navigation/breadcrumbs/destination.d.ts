import type { BreadcrumbItem } from './breadcrumbs.types.js';
export declare function destinationProps({ href, onPress }: BreadcrumbItem): {
    render: 'button';
    type: 'button';
    onPress: (() => void) | undefined;
    href?: undefined;
} | {
    type?: undefined;
    render: 'a';
    href: string;
    onPress: (() => void) | undefined;
};
//# sourceMappingURL=destination.d.ts.map