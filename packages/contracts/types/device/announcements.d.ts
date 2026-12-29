export interface Announcements {
    announceForAccessibility(message: string): void;
    announceForAccessibilityWithOptions(message: string, options: {
        queue: boolean;
    }): void;
}
