import type { AlertRequest, DialogResult } from '@thestralui/contracts/system-ui/presentations';
type DialogHost = {
    dialog(request: AlertRequest, actionSheet: boolean, dark: boolean): Promise<DialogResult>;
};
export declare let windowAlert: (host: DialogHost, request: AlertRequest, dark: boolean, kind: 'alert' | 'actionSheet') => () => Promise<DialogResult>;
export declare function bindPresentations(host: {
    windowAlert: typeof windowAlert;
}): void;
export {};
//# sourceMappingURL=presentations.d.ts.map