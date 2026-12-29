import type { ViewInstance as View } from '@thestralui/react-native-types';
import type { ThestralUIElementMethods as HostMethods } from './contracts/host.js';
export type ThestralUIElementMethods = HostMethods<View | WebElement>;
export type ThestralUIElement = (WebElement & ThestralUIElementMethods) | View;
export type WebElement = HTMLElement;
/**
 * Web-specific element type that extends HTMLElement with ThestralUI methods.
 * Use this when you need an HTMLElement ref in web-only code.
 */
export type ThestralUIWebElement<T extends HTMLElement = HTMLElement> = T & ThestralUIElementMethods;
/**
 * Native-specific element type (View).
 * Use this when you need a View ref in native-only code.
 */
export type ThestralUINativeElement = View;
//# sourceMappingURL=types.d.ts.map