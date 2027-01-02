declare const paths: {
    play: string;
    pause: string;
    replay: string;
    loud: string;
    silent: string;
    captions: string;
    fullscreen: string;
};
type Props = {
    system: boolean;
    name: keyof typeof paths;
    label: string;
    testID?: string;
    active?: boolean;
    onPress(): void;
};
export declare function PlayerButton({ system, name, label, testID, active, onPress }: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=player-button.d.ts.map