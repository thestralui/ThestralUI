import { type PropsWithChildren } from 'react';
import { type NavigationStackHosts as StackBindings } from './stackHosts.js';
import { type ExpoStackHosts } from './stackAdapter.js';
export { useStackHosts } from './stackHosts.js';
type NativeHosts = ExpoStackHosts<'xmark'>;
export type NavigationStackHosts<Hosts extends NativeHosts = NativeHosts> = StackBindings | (Hosts & ExpoStackHosts<StackSymbol<Hosts>>);
type StackSymbol<Hosts extends NativeHosts> = Extract<React.ComponentProps<Hosts['Stack']['Toolbar']['Button']>['icon'], string>;
export declare function NavigationStackProvider<Hosts extends NativeHosts>({ value, children, }: PropsWithChildren<{
    value: NavigationStackHosts<Hosts> | null;
}>): import("react").JSX.Element;
//# sourceMappingURL=stackEntry.d.ts.map