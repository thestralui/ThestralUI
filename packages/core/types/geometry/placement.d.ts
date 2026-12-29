export type Point = [number, number];
type Polygon = Point[];
export type Side = 'top' | 'bottom' | 'left' | 'right';
type Rect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export declare function isPointInPolygon(point: Point, polygon: Polygon): boolean;
export declare function isInside(point: Point, rect: Rect): boolean;
type Bounds = Rect & {
    left: number;
    top: number;
    right: number;
    bottom: number;
};
export declare function placementPolygons([x, y]: Point, side: Side, refRect: Bounds, rect: Bounds, buffer: number): {
    poly: Polygon;
    rectPoly: Polygon;
} | null;
export {};
//# sourceMappingURL=placement.d.ts.map