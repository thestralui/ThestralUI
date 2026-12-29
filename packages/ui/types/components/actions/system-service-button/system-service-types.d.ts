import type { ReactNode } from 'react';
export type { MapProps, MapMarker } from '../../media/map/map.model.js';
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
    style?: import('../../../styling/ports/native-host.js').StyleProp<import('../../../styling/ports/native-host.js').ViewStyle>;
    kind: 'applePay' | 'appleSignIn' | 'appleWallet';
    disabled?: boolean;
    onPress: () => void;
    testID?: string;
    /** Another payment or account action provided by the application on other platforms. */
    fallback?: ReactNode;
};
export type { ApplePaymentRequest, ApplePaymentAuthorization, } from '../../../runtime/ports/apple-payment.js';
//# sourceMappingURL=system-service-types.d.ts.map