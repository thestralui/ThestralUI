import { type AppliedLoweredModule } from '../../index.js';
/**
 * Link the host selected by setup directly into an island's in-memory graph.
 * The application still owns every installation and all stateful operations.
 * Static imports let the bundler discard providers without any island readers.
 */
export declare function linkIslandHosts(root: string): Map<string, AppliedLoweredModule>;
//# sourceMappingURL=hostLinks.d.ts.map