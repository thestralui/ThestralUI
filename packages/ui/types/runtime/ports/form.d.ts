import type { ComponentRef } from 'react';
export declare let activateSubmitter: (node: unknown) => void;
export declare let formHost: (node: unknown) => ComponentRef<'form'> | null;
export declare let requestFormSubmission: (form: ComponentRef<'form'>) => (submitter?: ComponentRef<'span'> | null) => void;
export declare let focusInvalid: (control: {
    focus?: () => void;
    select?: () => void;
    tagName?: string;
    closest?: (selector: string) => NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>> | null;
    matches?: (selector: string) => boolean;
} | null) => boolean;
export declare let retainsSubmitFocus: (trigger: unknown, requireConnected?: boolean) => trigger is ComponentRef<'span'>;
export declare function bindForm(host: {
    activateSubmitter: typeof activateSubmitter;
    formHost: typeof formHost;
    requestFormSubmission: typeof requestFormSubmission;
    focusInvalid: typeof focusInvalid;
    retainsSubmitFocus: typeof retainsSubmitFocus;
}): void;
//# sourceMappingURL=form.d.ts.map