import { Node, type SourceFile } from 'ts-morph';
import type { Flag } from './convert.js';
import type { ModifierRegistryView } from './grammar.js';
interface ContainerTarget {
    /** the group name the declaration carries, or the empty string for the unnamed group */
    group: string;
    /** a consumer named this group, so the container needs a name to match */
    named: boolean;
    /** set when the render-tree relationship could not be proven from the source */
    flag: Flag | null;
}
export interface ContainerPlan {
    /** keyed by the node declaring `group`, for the declarations that get a container */
    targets: ReadonlyMap<Node, ContainerTarget>;
    /** keyed by the node holding the legacy container-size condition */
    unresolved: ReadonlyMap<Node, Flag>;
}
export declare function planContainers(sourceFile: SourceFile, registry: ModifierRegistryView): ContainerPlan;
export {};
//# sourceMappingURL=containers.d.ts.map