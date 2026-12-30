import type React from 'react';
import type { CreateNativeToastOptions, NativeToastRef } from './toast.types.js';
export type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info' | 'loading';
export interface ToastT {
    id: string | number;
    toasterId?: string;
    title: React.ReactNode | (() => React.ReactNode);
    description?: React.ReactNode | (() => React.ReactNode);
    type?: ToastType;
    icon?: React.ReactNode;
    jsx?: React.ReactElement;
    dismissible?: boolean;
    duration?: number;
    promise?: PromiseT;
    action?: ToastAction;
    cancel?: ToastAction;
    closeButton?: boolean;
    onDismiss?: (toast: ToastT) => void;
    onAutoClose?: (toast: ToastT) => void;
    delete?: boolean;
    style?: React.CSSProperties;
    className?: string;
    burntOptions?: CreateNativeToastOptions['burntOptions'];
    notificationOptions?: CreateNativeToastOptions['notificationOptions'];
    /** Custom user data */
    data?: Record<string, unknown>;
}
export interface ToastAction {
    label: string;
    onClick?: (event: React.MouseEvent) => void;
}
export interface ToastToDismiss {
    id: string | number;
    dismiss: true;
}
export type ToastUpdate = ToastT | ToastToDismiss | {
    id: ToastT['id'];
    move: true;
};
export type ExternalToast = Omit<ToastT, 'id' | 'title' | 'type' | 'delete' | 'promise'> & {
    id?: string | number;
};
export type PromiseT<Data = any> = Promise<Data> | (() => Promise<Data>);
export interface PromiseData<Data = any> {
    loading?: React.ReactNode | (() => React.ReactNode);
    success?: React.ReactNode | ((data: Data) => React.ReactNode);
    error?: React.ReactNode | ((error: any) => React.ReactNode);
    description?: React.ReactNode | ((data: any) => React.ReactNode);
    finally?: () => void;
}
type TitleT = React.ReactNode | (() => React.ReactNode);
export declare const ToastState: {
    subscribe(subscriber: (toast: ToastUpdate) => void): () => void;
    readonly retire: (toast: ToastT) => boolean;
    readonly dismissedToasts: Set<string | number>;
    readonly dismiss: (id?: string | number) => string | number | undefined;
    readonly native: {
        next: number;
        indicator?: object;
    };
};
export declare const toast: ((title: TitleT, data?: ExternalToast) => string | number) & {
    success: (title: TitleT, data?: ExternalToast) => string | number;
    error: (title: TitleT, data?: ExternalToast) => string | number;
    warning: (title: TitleT, data?: ExternalToast) => string | number;
    info: (title: TitleT, data?: ExternalToast) => string | number;
    loading: (title: TitleT, data?: ExternalToast) => string | number;
    promise: <Data>(promise: PromiseT<Data>, options?: PromiseData<Data>) => {
        unwrap: () => Promise<Data>;
    } | (string & {
        unwrap: () => Promise<Data>;
    }) | (number & {
        unwrap: () => Promise<Data>;
    }) | undefined;
    custom: (jsx: (id: string | number) => React.ReactElement, data?: ExternalToast) => string | number;
    dismiss: (id?: string | number) => string | number | undefined;
    message: (title: TitleT, data?: ExternalToast) => string | number;
    getHistory: () => {
        id: string | number;
        toasterId?: string;
        title: React.ReactNode | (() => React.ReactNode);
        description?: React.ReactNode | (() => React.ReactNode);
        type?: ToastType;
        icon?: React.ReactNode;
        jsx?: React.ReactElement;
        dismissible?: boolean;
        duration?: number;
        promise?: PromiseT;
        action?: ToastAction;
        cancel?: ToastAction;
        closeButton?: boolean;
        onDismiss?: (toast: ToastT) => void;
        onAutoClose?: (toast: ToastT) => void;
        delete?: boolean;
        style?: React.CSSProperties;
        className?: string;
        burntOptions?: CreateNativeToastOptions['burntOptions'];
        notificationOptions?: CreateNativeToastOptions['notificationOptions'];
        /** Custom user data */
        data?: Record<string, unknown>;
    }[];
    getToasts: () => ToastT[];
};
export type { NativeToastRef };
//# sourceMappingURL=toast-state.d.ts.map