import type { ReactNode } from 'react';
export type MapMarker = {
    id: string;
    title: string;
    latitude: number;
    longitude: number;
};
export type MapProps = {
    label: string;
    markers: readonly MapMarker[];
    center: {
        latitude: number;
        longitude: number;
    };
    /** Initial slippy-map zoom. */
    zoom?: number;
    height?: number;
    testID?: string;
    onSelect?: (id: string) => void;
    labels?: {
        zoomIn: string;
        zoomOut: string;
        cluster?: (count: number) => string;
        /** Distinguish equally sized groups and the place chooser on the portable map. */
        group?: (count: number, member: MapMarker, action: 'zoom' | 'choose') => string;
        /** The localized number painted inside a group of places. */
        count?: (count: number) => string;
        /** Dismiss the place list when zoom cannot separate its markers. */
        cancel?: string;
    };
    /** Optional georeferenced image of a service area, in XYZ tile coordinates. */
    basemap?: {
        source: string;
        zoom: number;
        tileX: number;
        tileY: number;
        columns: number;
        rows: number;
        attribution: readonly {
            title: string;
            url: string;
        }[];
    };
};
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
    kind: 'applePay' | 'appleSignIn' | 'appleWallet';
    disabled?: boolean;
    onPress: () => void;
    testID?: string;
    /** Another payment or account action provided by the application on other platforms. */
    fallback?: ReactNode;
};
export type ApplePaymentRequest = {
    merchantIdentifier: string;
    countryCode: string;
    currencyCode: string;
    label: string;
    /** Decimal amount in major units. */
    amount: string;
};
export type ApplePaymentAuthorization = {
    transactionIdentifier: string;
    /** PassKit's encrypted payment data, encoded in base64 for the merchant processor. */
    paymentData: string;
};
//# sourceMappingURL=systemServiceTypes.d.ts.map