import type { ComponentType } from "react";
import type { ExpoMenuViewProps } from "./expoMenu.js";
import type { createSwiftMenu } from "./swiftMenu.js";
type Renderer = ComponentType<ExpoMenuViewProps>;
export declare function loadExpoMenu(isIOS: () => boolean, createSwift: (options: Parameters<typeof createSwiftMenu>[0]) => Renderer, androidMenuView: (load: () => Renderer) => Renderer): Renderer | null;
export {};

//# sourceMappingURL=loadExpoMenu.d.ts.map