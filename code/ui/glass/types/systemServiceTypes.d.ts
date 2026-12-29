import type { ReactNode } from 'react';
export type { MapProps, MapMarker } from './mapRules.js';
export type LivePhotoProps = {
    /** A picker handle or the local image and video resources of a paired Live Photo. */
    source: {
        identifier: string;
    } | {
        imageURI: string;
        videoURI: string;
    };
    label: string;
    height?: number;
    testID?: string;
    poster?: ReactNode;
    onLoad?: (ready: boolean) => void;
};
export type SystemServiceButtonProps = {
    style?: import('react-native').StyleProp<import('react-native').ViewStyle>;
    kind: 'applePay' | 'appleSignIn' | 'appleWallet';
    disabled?: boolean;
    onPress: () => void;
    testID?: string;
    /** Another payment or account action provided by the application on other platforms. */
    fallback?: ReactNode;
};
export type { ApplePaymentRequest, ApplePaymentAuthorization } from './applePayment.js';
//# sourceMappingURL=systemServiceTypes.d.ts.map