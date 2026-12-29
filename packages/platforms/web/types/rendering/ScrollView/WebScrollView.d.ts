import * as React from 'react';
export type { ScrollViewMethods, ScrollViewRef } from './types';
import type { ScrollViewRef } from './types';
export declare const WebScrollView: React.ForwardRefExoticComponent<Omit<any, "ref"> & React.RefAttributes<ScrollViewRef>> & {
    displayName: string;
};
