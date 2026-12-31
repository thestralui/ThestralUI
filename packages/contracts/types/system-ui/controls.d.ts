import type { ComponentType, ReactNode } from 'react';
import type { ControlHost, NativeControl } from '@thestralui/core/controls/decide';
export type HostCatalogue<Value> = Readonly<Record<ControlHost, Value>>;
export type ControlSnapshot<Module> = Readonly<{
    platform: 'ios' | 'android' | 'web';
    version: number;
    isPad?: boolean;
    liquidGlassActive: boolean;
    modules: Readonly<Record<string, Module>>;
}>;
export type ControlEvent<Payload> = {
    nativeEvent: Payload;
};
export type ControlProps = {
    identifier?: string;
    testID?: string;
    children?: ReactNode;
    style?: unknown;
    enabled?: boolean;
    accessible?: boolean;
    onActivate?(): void;
};
export interface MapHostProps {
    mapLabel: string;
    places: readonly {
        id: string;
        title: string;
        latitude: number;
        longitude: number;
    }[];
    camera: {
        latitude: number;
        longitude: number;
        zoom: number;
    };
    dark?: boolean;
    clusterLabels?: Record<string, string>;
    showsPointsOfInterest?: boolean;
    zoomOnCluster?: boolean;
    onClusterCounts?(event: ControlEvent<{
        counts: number[];
    }>): void;
    onSelectPlace?(event: ControlEvent<{
        id: string;
    }>): void;
}
export type ControlPayloads = {
    map: MapHostProps;
    materialMap: MapHostProps;
    windowTint: {
        controlAccent: unknown;
    };
    switch: {
        value: boolean;
        onValueChange(value: boolean): void;
    };
    refreshControl: {
        refreshing: boolean;
        onRefresh(): void;
    };
    textInput: {
        value?: string;
        onChangeText?(text: string): void;
    };
};
export type HostProps<Id extends ControlHost> = ControlProps & (Id extends keyof ControlPayloads ? ControlPayloads[Id] : object);
export interface Controls {
    controlHost<Props extends object>(name: NativeControl): ComponentType<Props> | null;
    selectTriggerHost<Props extends object>(): ComponentType<Props> | null;
    resolveHost<Id extends ControlHost>(id: Id): ComponentType<HostProps<Id>> | null;
}
export interface BridgeOwner {
    next(bridge: object): number;
    track(release: () => void): () => void;
    dispose(): void;
}
//# sourceMappingURL=controls.d.ts.map