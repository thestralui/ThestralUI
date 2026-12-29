import type { ThestralUIElementMethods as ThestralUIElement } from '@thestralui/contracts/rendering/host';
/**
 * Narrows a ThestralUIElement to an HTMLElement, with optional generic for further casting.
 * Throws if the element is not an instanceof HTMLElement.
 *
 * @example
 * ```tsx
 * const el = getWebElement(ref.current) // HTMLElement
 * const input = getWebElement<HTMLInputElement>(ref.current) // HTMLInputElement
 * ```
 */
export declare function getWebElement<T extends HTMLElement = HTMLElement>(element: ThestralUIElement | null | undefined): T;
//# sourceMappingURL=getWebElement.d.ts.map