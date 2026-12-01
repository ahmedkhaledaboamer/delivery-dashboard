import { useEffect, useRef, type ReactNode, type Ref } from "react";
import L from "leaflet";
import { AttributionControl, MapContainer, TileLayer, useMap, ZoomControl } from "react-leaflet";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useTheme } from "@/lib/theme";
import { DUBAI_CENTER } from "./markers";

/**
 * Basemap tiles per theme. CARTO's free Positron / Dark Matter tiles
 * (https://{s}.basemaps.cartocdn.com/{light_all|dark_all}/{z}/{x}/{y}{r}.png) now answer every request with an
 * "API KEY REQUIRED" placeholder, so we use Esri's keyless Light / Dark Gray Canvas (base + label layer),
 * which has the same quiet look. Swap the URLs here to change provider.
 */
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
const TILES = {
  light: { base: `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, labels: `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}` },
  dark: { base: `${ESRI}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, labels: `${ESRI}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}` },
};
const ATTRIBUTION = '&copy; <a href="https://www.esri.com">Esri</a>, HERE, Garmin &middot; &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Basemap that follows the app theme (light / dark gray canvas + labels). */
export function ThemedTileLayer() {
  const { resolved } = useTheme();
  const tiles = TILES[resolved];
  return (
    <>
      <TileLayer key={`base-${resolved}`} url={tiles.base} attribution={ATTRIBUTION} maxNativeZoom={16} maxZoom={19} />
      <TileLayer key={`labels-${resolved}`} url={tiles.labels} maxNativeZoom={16} maxZoom={19} zIndex={2} />
    </>
  );
}

/** Keeps Leaflet's size in sync with its container (sidebar collapse, responsive layouts). */
export function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/**
 * Fits the map to `points` whenever `fitKey` changes (not on every point update, so live data
 * doesn't keep yanking the view around).
 */
export function FitBounds({ points, fitKey, padding = 48, maxZoom = 15 }: { points: [number, number][]; fitKey: string; padding?: number; maxZoom?: number }) {
  const map = useMap();
  const latest = useRef(points);
  useEffect(() => {
    latest.current = points;
  });
  useEffect(() => {
    const pts = latest.current;
    if (!pts.length) return;
    if (pts.length === 1) map.setView(pts[0], maxZoom, { animate: false });
    else map.fitBounds(L.latLngBounds(pts), { padding: [padding, padding], maxZoom, animate: false });
  }, [map, fitKey, padding, maxZoom]);
  return null;
}

/**
 * Map shell used across the dashboard: themed tiles, auto-resize, controls placed on the end side.
 * The Leaflet container itself stays `dir="ltr"` (Leaflet doesn't support RTL); `overlay` content is
 * rendered on top in the page direction.
 */
export function BaseMap({
  children,
  overlay,
  className,
  center = DUBAI_CENTER,
  zoom = 11,
  scrollWheelZoom = true,
  ref,
  whenReady,
  label,
}: {
  children?: ReactNode;
  overlay?: ReactNode;
  className?: string;
  center?: [number, number];
  zoom?: number;
  scrollWheelZoom?: boolean;
  ref?: Ref<L.Map>;
  whenReady?: () => void;
  /** Accessible name for the map region. */
  label?: string;
}) {
  const { dir } = useI18n();
  const corner = dir === "rtl" ? "bottomleft" : "bottomright";
  return (
    // leaflet.css is unlayered, so overrides from Tailwind utilities need `!`.
    <div
      className={cn("relative isolate overflow-hidden bg-subtle [&_.leaflet-control-attribution]:text-[10px]! [&_.leaflet-control-attribution]:leading-4!", className)}
      role="region"
      aria-label={label}
    >
      <div dir="ltr" className="absolute inset-0 z-0">
        <MapContainer
          ref={ref}
          center={center}
          zoom={zoom}
          minZoom={9}
          zoomControl={false}
          attributionControl={false}
          scrollWheelZoom={scrollWheelZoom}
          whenReady={whenReady}
          className="size-full"
        >
          <ThemedTileLayer />
          <AutoResize />
          {/* Bottom corners stack upwards: add attribution first so it sits under the zoom buttons. */}
          <AttributionControl position={corner} prefix={false} />
          <ZoomControl position={corner} />
          {children}
        </MapContainer>
      </div>
      {overlay}
    </div>
  );
}
