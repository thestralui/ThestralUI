export declare let orderItems: <Item extends {
    ref: {
        current: unknown;
    };
}>(container: unknown, items: Item[]) => Item[];
export declare function bindRuntimeOverlayOrder(host: {
    orderItems: typeof orderItems;
}): void;
//# sourceMappingURL=order.d.ts.map