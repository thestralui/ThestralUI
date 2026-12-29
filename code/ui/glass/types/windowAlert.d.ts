import type { AlertRequest, DialogResult } from './contracts/presentations.js';
type DialogHost = {
    dialog(request: AlertRequest, actionSheet: boolean, dark: boolean): Promise<DialogResult>;
};
export declare function windowAlert(host: DialogHost, request: AlertRequest, dark: boolean, kind: 'alert' | 'actionSheet'): () => Promise<DialogResult>;
export {};
//# sourceMappingURL=windowAlert.d.ts.map