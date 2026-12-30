type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>;
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>;
export declare function observeSelectPointer(trackOpening: (event: MouseEvent) => void, mouseUp: (event: MouseEvent) => void): () => void;
export declare function isEditableComboBox(host: unknown): boolean | undefined;
export declare function hasSelectFocus(host: Target): boolean;
export declare function focusSelectOption(host: Host): void;
export declare function triggerContains(trigger: unknown, target: unknown): boolean;
export declare function restoreTriggerFocus(trigger: unknown): void;
export declare function selectLabelledBy(reference: unknown, id: string | undefined): string | undefined;
export declare function focusActiveOption(viewport: Host | null, fallback: Host | null | undefined): void;
export {};
//# sourceMappingURL=select-events.d.ts.map