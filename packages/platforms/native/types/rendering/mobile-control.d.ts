import { type ComponentType } from 'react';
type StaticKey<T> = T extends unknown ? keyof T : never;
export declare function mobileControl<T extends ComponentType<any>>(load: () => T, statics?: StaticKey<T>[]): T;
export {};
//# sourceMappingURL=mobile-control.d.ts.map