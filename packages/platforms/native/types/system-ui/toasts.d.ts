import type { MaterialToasts } from '@thestralui/contracts/system-ui/toasts';
import type { Presentations } from '@thestralui/contracts/system-ui/presentations';
type Notice = Omit<Parameters<MaterialToasts['showToast']>[0], 'id'> & {
    id: string | number;
};
export declare function materialToast(host: MaterialToasts, notice: Notice): {
    close: () => void;
    show: () => Promise<string>;
};
export declare function actionToast(host: Pick<Presentations, 'alert' | 'dismissAlert'>, { id, title, description, action, cancel, }: Omit<Notice, 'id' | 'duration'> & {
    id: string;
}): {
    close: () => undefined;
    show: () => Promise<import("@thestralui/contracts/system-ui/presentations").DialogResult>;
};
export {};
//# sourceMappingURL=toasts.d.ts.map