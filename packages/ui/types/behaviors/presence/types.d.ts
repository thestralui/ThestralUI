export type VariantLabels = string | string[];
/**
 * @public
 */
export interface AnimatePresenceProps {
    /**
     * Determines how to handle entering and exiting elements.
     * - "sync": Default. Elements animate in and out simultaneously.
     * - "wait": Wait for exit to finish before entering.
     *
     * @public
     */
    mode?: 'sync' | 'wait';
    /**
     * By passing `initial={false}`, `AnimatePresence` will disable any initial animations on children
     * that are present when the component is first rendered.
     *
     * @public
     */
    initial?: boolean;
    /**
     * Pass a value to exiting children. The last committed value is held
     * until the exit completes or the keyed child returns.
     *
     * @public
     */
    custom?: object;
    /**
     * Fires when all exiting nodes have completed animating out.
     *
     * @public
     */
    onExitComplete?: () => void;
    /**
     * Refresh the presence context when sibling layout can change.
     *
     * @internal
     */
    presenceAffectsLayout?: boolean;
    /** @internal Remain mounted with an absent presence value after exit. */
    present?: boolean;
    passThrough?: boolean;
}
//# sourceMappingURL=types.d.ts.map