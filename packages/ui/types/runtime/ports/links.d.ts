import type { Links } from '@thestralui/contracts/device/links';
export declare let openLink: (links: Links, url: string, failed?: () => void) => Promise<void>;
export declare function bindLinks(host: {
    openLink: typeof openLink;
}): void;
//# sourceMappingURL=links.d.ts.map