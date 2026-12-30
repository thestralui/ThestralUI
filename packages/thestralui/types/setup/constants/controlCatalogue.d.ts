import type { NativeControl } from '@thestralui/core/controls/decide';
import { type Table } from './control-implementations.js';
import { expoModules } from '@thestralui/expo-modules/registry';
export type Peer = (typeof expoModules)[keyof typeof expoModules];
export declare const controlImplementations: Readonly<Record<NativeControl, Table<Peer>>>;
//# sourceMappingURL=controlCatalogue.d.ts.map