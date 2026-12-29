import type { MaterialToasts } from '@thestralui/contracts/system-ui/toasts';
import type { Presentations, DialogResult } from '@thestralui/contracts/system-ui/presentations';
type Notice = Omit<Parameters<MaterialToasts['showToast']>[0], 'id'> & {
    id: string | number;
};
export declare let materialToast: (host: MaterialToasts, notice: Notice) => {
    close: () => void;
    show: () => Promise<string>;
};
export declare let actionToast: (host: Pick<Presentations, 'alert' | 'dismissAlert'>, notice: Omit<Notice, 'id' | 'duration'> & {
    id: string;
}) => {
    close: () => undefined;
    show: () => Promise<DialogResult>;
};
export declare function bindToasts(host: {
    materialToast: typeof materialToast;
    actionToast: typeof actionToast;
}): void;
export {};
//# sourceMappingURL=toasts.d.ts.map