import type { AlertRequest, DialogResult } from '@thestralui/contracts/system-ui/presentations';
type DialogHost = {
    dialog(request: AlertRequest, actionSheet: boolean, dark: boolean): Promise<DialogResult>;
};
export declare function windowAlert(host: DialogHost, request: AlertRequest, dark: boolean, kind: 'alert' | 'actionSheet'): () => Promise<DialogResult>;
export {};
//# sourceMappingURL=presentations.d.ts.map