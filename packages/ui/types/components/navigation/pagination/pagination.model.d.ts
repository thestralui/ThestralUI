export declare function pageWindow(count: number, page: number, limit?: number): {
    total: number;
    index: number;
    pages: (number | "after" | "before")[];
};
