import type { BreadcrumbItem } from './breadcrumbs.types.js';
export declare function destinationProps({ href, onPress, render }: BreadcrumbItem, menu?: boolean): {
    render: import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    type?: undefined;
    href?: undefined;
    onPress?: undefined;
} | {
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