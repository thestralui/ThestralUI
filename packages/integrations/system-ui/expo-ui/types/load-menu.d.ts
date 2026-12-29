import type { ComponentType } from 'react';
import type { ExpoMenuViewProps } from './menu';
import type { createSwiftMenu } from './swift-menu';
type Renderer = ComponentType<ExpoMenuViewProps>;
export declare function loadExpoMenu(isIOS: () => boolean, createSwift: (options: Parameters<typeof createSwiftMenu>[0]) => Renderer, androidMenuView: (load: () => Renderer) => Renderer): Renderer | null;
export {};
