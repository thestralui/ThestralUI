import type { MaterialToasts } from './contracts/toasts.js';
import type { Presentations } from './contracts/presentations.js';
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
    show: () => Promise<import("./contracts/presentations.js").DialogResult>;
};
export {};
//# sourceMappingURL=materialToast.d.ts.map