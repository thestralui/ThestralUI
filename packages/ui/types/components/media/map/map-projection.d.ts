import { type MapMarker } from './map.model.js';
export { centeredOrigin, fitMapCamera, mapPoint, mapZoom, pinGlyph, tileSize, tileWindow, validMarker, zoomControls, } from './map.model.js';
export declare function clusterCenter(center: number, span: number, extent: number): number;
export declare function visibleMapPins(markers: readonly MapMarker[], camera: {
    x: number;
    y: number;
    zoom: number;
}, width: number, height: number, group: boolean, clusterTarget?: number): {
    marker: MapMarker;
    x: number;
    y: number;
    count: number;
    frame: {
        left: number;
        top: number;
        size: number;
        tipUp: boolean;
    };
    choices?: Set<string>;
}[];
//# sourceMappingURL=map-projection.d.ts.map