import type { ComponentType, ReactNode } from 'react';
export type Length = number | string;
export interface Paint {
    id?: string;
    children?: ReactNode;
    fill?: string;
    stroke?: string;
    strokeWidth?: Length;
    strokeLinecap?: 'butt' | 'round' | 'square';
    strokeLinejoin?: 'miter' | 'round' | 'bevel';
    strokeDasharray?: string;
    opacity?: number;
    transform?: string;
    clipPath?: string;
}
export interface Point {
    x?: Length;
    y?: Length;
}
export interface Size {
    width?: Length;
    height?: Length;
}
export interface Segment {
    x1?: Length;
    y1?: Length;
    x2?: Length;
    y2?: Length;
}
export type Shape<Props = object> = ComponentType<Paint & Props>;
export interface Vector {
    Svg: Shape<Size & {
        viewBox?: string;
        testID?: string;
        accessibilityLabel?: string;
    }>;
    G: Shape;
    Path: Shape<{
        d: string;
    }>;
    Rect: Shape<Point & Size & {
        rx?: Length;
        ry?: Length;
    }>;
    Circle: Shape<{
        cx?: Length;
        cy?: Length;
        r: Length;
    }>;
    Ellipse: Shape<{
        cx?: Length;
        cy?: Length;
        rx: Length;
        ry: Length;
    }>;
    Line: Shape<Segment>;
    Polyline: Shape<{
        points: string;
    }>;
    Polygon: Shape<{
        points: string;
    }>;
    Text: Shape<Point & {
        fontSize?: Length;
        textAnchor?: 'start' | 'middle' | 'end';
    }>;
    Defs: Shape;
    ClipPath: Shape;
    LinearGradient: Shape<Segment>;
    Stop: Shape<{
        offset: Length;
        stopColor: string;
        stopOpacity?: number;
    }>;
}
//# sourceMappingURL=vector.d.ts.map