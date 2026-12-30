import type { ComponentProps, ComponentType } from 'react';
import type { Vector } from '@thestralui/contracts/rendering/vector';
type Shape<Name extends keyof Vector, Props extends keyof ComponentProps<'svg'>> = ComponentType<ComponentProps<Vector[Name]> & Pick<ComponentProps<'svg'>, Props>>;
export declare let Svg: Shape<'Svg', 'onPointerMove' | 'onPointerLeave'>;
export declare let Circle: Shape<'Circle', 'pathLength'>;
export declare let G: Vector['G'];
export declare let Line: Shape<'Line', 'strokeOpacity'>;
export declare let Polygon: Shape<'Polygon', 'fillOpacity'>;
export declare let Polyline: Vector['Polyline'];
export declare let Rect: Vector['Rect'];
export declare let Text: Shape<'Text', 'dominantBaseline'>;
export declare let Path: Shape<'Path', 'strokeOpacity'>;
export declare function bindVector(host: {
    Svg: typeof Svg;
    Circle: typeof Circle;
    G: typeof G;
    Line: typeof Line;
    Polygon: typeof Polygon;
    Polyline: typeof Polyline;
    Rect: typeof Rect;
    Text: typeof Text;
    Path: typeof Path;
}): void;
export {};
//# sourceMappingURL=vector.d.ts.map