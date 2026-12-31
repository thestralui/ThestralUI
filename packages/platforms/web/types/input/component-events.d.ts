type BrowserEvents = WindowEventMap & DocumentEventMap & HTMLElementEventMap;
export declare function listenForEvents(change: (listen: <K extends string>(target: EventTarget | null | undefined, type: K, listener: (event: K extends keyof BrowserEvents ? BrowserEvents[K] : Event) => void, capture?: boolean) => void) => void): () => void;
export declare function subscribeInput(release: (event: Event) => void, interaction: (type: string) => void): (() => void) | undefined;
export {};
//# sourceMappingURL=component-events.d.ts.map