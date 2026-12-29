type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>;
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>;
export declare function activateSubmitter(node: unknown): void;
export declare function formHost(node: unknown): HTMLFormElement | null;
export declare function requestFormSubmission(form: HTMLFormElement): (submitter?: HTMLElement | null) => void;
export declare function focusInvalid(control: {
    focus?: () => void;
    select?: () => void;
    tagName?: string;
    closest?: (selector: string) => Target | null;
    matches?: (selector: string) => boolean;
} | null): boolean;
export declare function retainsSubmitFocus(trigger: unknown, requireConnected?: boolean): trigger is Host;
export {};
//# sourceMappingURL=formHost.d.ts.map