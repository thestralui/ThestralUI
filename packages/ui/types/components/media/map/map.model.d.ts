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
    /** Include the system map’s own points of interest alongside markers. */
    showsPointsOfInterest?: boolean;
    /** Initial slippy-map zoom. */
    zoom?: number;
    zoomOnCluster?: boolean;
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
    /** XYZ tile provider and attribution for web and same-style maps. No requests are sent by default. */
    tileSource?: {
        url: (zoom: number, column: number, row: number) => string;
        attribution: readonly {
            title: string;
            url: string;
        }[];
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
export declare const tileSize = 256;
export declare const pinGlyph: {
    readonly width: 30;
    readonly height: 36;
    readonly minWidth: 20;
};
export declare const zoomControls: {
    readonly inset: 8;
    readonly gap: 2;
};
type MapFrame = {
    left: number;
    top: number;
    size: number;
    tipUp: boolean;
};
type MapPin = {
    marker: MapMarker;
    x: number;
    y: number;
    count: number;
    frame: MapFrame;
    choices?: Set<string>;
};
export declare function centeredOrigin(center: number, extent: number): number;
export declare function clusterCenter(center: number, span: number, extent: number, isAndroid: boolean): number;
export declare function mapZoom(value?: number): number;
export declare function mapPoint(latitude: number, longitude: number, zoom: number): {
    x: number;
    y: number;
};
export declare function validMarker(marker: MapMarker): boolean;
export declare function tileWindow(x: number, y: number, width: number, height: number, zoom: number, url: NonNullable<MapProps['tileSource']>['url']): {
    key: string;
    uri: string;
    left: number;
    top: number;
}[];
export declare function fitMapCamera(camera: {
    x: number;
    y: number;
    zoom: number;
}, width: number, height: number, image?: MapProps['basemap']): {
    x: number;
    y: number;
    zoom: number;
    raster: undefined;
    minZoom: number;
    maxZoom: number;
} | {
    x: number;
    y: number;
    zoom: number;
    minZoom: number;
    maxZoom: number;
    raster: {
        left: number;
        top: number;
        width: number;
        height: number;
    };
};
/** Group nearby projected pins so a group can be selected at the current scale. */
export declare function visibleMapPins(markers: readonly MapMarker[], camera: {
    x: number;
    y: number;
    zoom: number;
}, width: number, height: number, group: boolean, isAndroid: boolean, minimumControlSize: number, clusterTarget?: number): MapPin[];
export {};
//# sourceMappingURL=map.model.d.ts.map