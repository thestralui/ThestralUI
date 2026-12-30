import type { Announcements } from '@thestralui/contracts/device/announcements';
export declare let announce: (reader: Partial<Announcements> | undefined, message: string, queue?: boolean) => void;
export declare function bindAnnouncements(host: {
    announce: typeof announce;
}): void;
//# sourceMappingURL=announcements.d.ts.map