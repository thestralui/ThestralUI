import type { ComponentType, ReactNode } from 'react';
type Length = number | string;
interface Paint {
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
interface Point {
    x?: Length;
    y?: Length;
}
interface Size {
    width?: Length;
    height?: Length;
}
interface Segment {
    x1?: Length;
    y1?: Length;
    x2?: Length;
    y2?: Length;
}
type Shape<Props = object> = ComponentType<Paint & Props>;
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
export {};
//# sourceMappingURL=vector.d.ts.map