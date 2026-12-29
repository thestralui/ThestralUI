import type { ComponentType, PropsWithChildren } from 'react';
export interface AppCommand {
    id: string;
    title: string;
    key: string;
    focusSearch?: boolean;
    shift?: boolean;
    enabled?: boolean;
    onPress: () => void;
}
type ValueEvent = {
    nativeEvent: {
        value: string;
    };
};
type CommandsHost = ComponentType<PropsWithChildren<{
    style: {
        flex: number;
    };
    accessible: boolean;
    commands: Omit<AppCommand, 'onPress'>[];
    onInvoke(event: ValueEvent): void;
}>>;
export declare function createCommandScope(Commands: CommandsHost, isAndroid: boolean): ({ children, commands, }: PropsWithChildren<{
    commands: readonly AppCommand[];
}>) => import("react").JSX.Element;
export declare function dispatchShortcut(commands: readonly AppCommand[], key: string, event: {
    shiftKey: boolean;
    preventDefault(): void;
}): void;
export {};
//# sourceMappingURL=CommandScope.d.ts.map