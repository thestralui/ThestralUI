import { type ComponentType, type ReactNode, type ReactElement } from 'react';
type ModalProps = {
    transparent: true;
    statusBarTranslucent: true;
    navigationBarTranslucent: true;
    visible: true;
    onRequestClose(): void;
    onShow(): void;
};
type WindowOptions = {
    modal: boolean;
    retained: boolean;
    open: boolean;
    readerHidden: boolean;
    dismiss(): void;
};
export declare function createPortalWindow(native: {
    useColorScheme(): string | null | undefined;
    StatusBar: ComponentType<{
        barStyle?: 'auto' | 'light-content' | 'dark-content' | 'default';
    }>;
}, RetainedWindow: ComponentType<Record<string, unknown>>, useThemeScheme: () => string | undefined | null): ({ modal, retained, open, readerHidden, dismiss, }: WindowOptions) => ((content: ReactNode, renderModal: (props: ModalProps, status: ReactNode, children: ReactNode) => ReactElement) => import("react").JSX.Element | null) | undefined;
export {};
//# sourceMappingURL=modalHost.d.ts.map