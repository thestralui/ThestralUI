import type { BreadcrumbItem } from './breadcrumbs.types.js';
export declare function destinationProps({ href, onPress, render }: BreadcrumbItem, menu?: boolean): {
    onPress?: undefined;
    render: import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    type?: undefined;
    href?: undefined;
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