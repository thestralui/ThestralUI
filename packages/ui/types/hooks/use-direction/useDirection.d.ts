import * as React from 'react';
type Direction = 'ltr' | 'rtl';
interface DirectionProviderProps {
    children?: React.ReactNode;
    dir: Direction;
}
export declare const DirectionProvider: React.FC<DirectionProviderProps>;
/** Pass null to let the platform decide when neither a prop nor a provider sets a direction. */
export declare function useDirection(localDir: Direction | undefined, fallback: null): Direction | undefined;
export declare function useDirection(localDir?: Direction, fallback?: Direction): Direction;
export declare const Provider: React.FC<DirectionProviderProps>;
export {};
//# sourceMappingURL=useDirection.d.ts.map