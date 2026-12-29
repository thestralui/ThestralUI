import type { NativeControl } from "./controlDecisions.js";
import { type Table } from "./controlHosts.js";
import { expoModules } from "./registry.js";
export type Peer = (typeof expoModules)[keyof typeof expoModules];
export declare const controlImplementations: Readonly<Record<NativeControl, Table<Peer>>>;

//# sourceMappingURL=controlCatalogue.d.ts.map