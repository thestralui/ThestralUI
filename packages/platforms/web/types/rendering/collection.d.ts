export declare function orderItems<Item extends {
    ref: {
        current: unknown;
    };
}>(container: unknown, items: Item[]): Item[];
