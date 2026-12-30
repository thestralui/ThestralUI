/**
 * EventSubscription represents a subscription to a particular event. It can
 * remove its own subscription.
 */
declare class _EventSubscription {
    subscriber: EventSubscriptionVendor;
    /**
     * @param {EventSubscriptionVendor} subscriber the subscriber that controls
     *   this subscription.
     */
    constructor(subscriber: EventSubscriptionVendor);
    /**
     * Removes this subscription from the subscriber that controls it.
     */
    remove(): void;
}
export { _EventSubscription };
export default _EventSubscription;
//# sourceMappingURL=_EventSubscription.d.ts.map