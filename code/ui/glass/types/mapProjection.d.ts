import type { MapMarker } from './systemServiceTypes.js';
export declare const tileSize = 256;
export declare function centeredOrigin(center: number, extent: number): number;
export declare function mapZoom(value?: number): number;
export declare function mapPoint(latitude: number, longitude: number, zoom: number): {
    x: number;
    y: number;
};
export declare function validMarker(marker: MapMarker): boolean;
export declare function tileWindow(x: number, y: number, width: number, height: number, zoom: number): {
    key: string;
    uri: string;
    left: number;
    top: number;
}[];
export declare function fitMapCamera(camera: {
    x: number;
    y: number;
    zoom: number;
}, width: number, height: number, image?: import('./systemServiceTypes.js').MapProps['basemap']): {
    x: number;
    y: number;
    zoom: number;
    raster: undefined;
} | {
    x: number;
    y: number;
    zoom: number;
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
}, width: number, height: number, group: boolean, clusterTarget?: number): {
    marker: MapMarker;
    x: number;
    y: number;
    count: number;
}[];
//# sourceMappingURL=mapProjection.d.ts.map