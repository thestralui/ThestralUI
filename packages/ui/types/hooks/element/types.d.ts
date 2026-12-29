import type { ViewInstance as View } from '../../styling/types/native/index.js';
import type { ThestralUIElementMethods as HostMethods } from '@thestralui/contracts/rendering/host';
export type ThestralUIElementMethods = HostMethods<View | WebElement>;
export type ThestralUIElement = (WebElement & ThestralUIElementMethods) | View;
export type WebElement = React.ComponentRef<'article'>;
/**
 * Web-specific element type that extends HTMLElement with ThestralUI methods.
 * Use this when you need an HTMLElement ref in web-only code.
 */
export type ThestralUIWebElement<T extends WebElement = WebElement> = T & ThestralUIElementMethods;
/**
 * Native-specific element type (View).
 * Use this when you need a View ref in native-only code.
 */
export type ThestralUINativeElement = View;
//# sourceMappingURL=types.d.ts.map