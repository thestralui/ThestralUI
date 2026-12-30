import React from 'react';
export declare function bindAdaptContent<Messages>(useMessages: () => Messages, MessageProvider: React.ComponentType<{
    messages: Messages;
    children?: React.ReactNode;
}>, PortalHost: React.ComponentType<{
    name: string;
}>, PortalItem: React.ComponentType<{
    hostName: string;
    passThrough?: boolean;
    children?: React.ReactNode;
}>, placement: () => 'relay' | 'linked' | 'replay'): (children: React.ReactNode, name: string | undefined, active: boolean) => {
    inline: React.JSX.Element;
    destination: React.JSX.Element | null;
} | {
    inline: React.ReactNode;
    destination: React.JSX.Element;
};
//# sourceMappingURL=nativeContent.d.ts.map