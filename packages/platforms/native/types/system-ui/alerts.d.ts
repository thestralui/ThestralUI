import type { AlertRequest } from '@thestralui/contracts/system-ui/presentations';
type AlertButton = {
    text: string;
    style?: 'default' | 'cancel' | 'destructive';
    onPress(): void;
};
type Alert = AlertRequest & {
    id: string;
    cancelable: boolean;
};
type Result = {
    action: string | null;
};
interface Presenter {
    dismissAlert?(id: string): void;
}
interface AlertHosts {
    ThestralPresentation?: Presenter & {
        alert(request: Alert): Promise<Result>;
    };
    ThestralMaterial?: Presenter & {
        dialogCancellation?: boolean;
        dialog(request: Alert, sheet: boolean, dark: boolean): Promise<Result>;
    };
}
type Fallback = {
    alert(title: string, message: string, actions: AlertButton[], options: {
        cancelable: boolean;
        onDismiss(): void;
    }): void;
};
export declare function presentAlert(session: {
    close?: () => void;
    result?: Promise<unknown>;
}, { platform, modules }: {
    platform: string;
    modules: AlertHosts;
}, moduleName: string | undefined, { title, description, actions, cancelable, dark, }: {
    title: string;
    description: string;
    actions: AlertButton[];
    cancelable: boolean;
    dark: boolean;
}, finish: () => void, failed: () => void, readFallback: () => Fallback): void;
export {};
//# sourceMappingURL=alerts.d.ts.map