import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import L from "leaflet";
import { RefreshCw } from "lucide-react";
import { useLiveFleet } from "@/api/hooks";
import { BaseMap } from "@/components/map/BaseMap";
import { filterOrders, filterRiders, sameSel, selKey, type FleetOrder, type OrderFilter, type RiderFilter, type Selection } from "@/components/map/live/fleet";
import { FleetLayer } from "@/components/map/live/FleetLayer";
import { MapLegend, StatChips, UpdatedPill, type ChipKey } from "@/components/map/live/FleetOverlays";
import { FleetPanel, type PanelTab } from "@/components/map/live/FleetPanel";
import { Button, ErrorState, IconButton, Spinner } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";

const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

export default function LiveMapPage() {
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const fleet = useLiveFleet();
  const data = fleet.data;

  // Optional deep link: /live?order=<id> or /live?rider=<id>
  const [initial] = useState<Selection | null>(() => {
    const o = params.get("order");
    const r = params.get("rider");
    return o ? { kind: "order", id: o } : r ? { kind: "rider", id: r } : null;
  });
  const [selected, setSelected] = useState<Selection | null>(initial);
  const [tab, setTab] = useState<PanelTab>(initial?.kind === "rider" ? "riders" : "orders");
  const [orderQ, setOrderQ] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderFilter>("all");
  const [riderQ, setRiderQ] = useState("");
  const [riderStatus, setRiderStatus] = useState<RiderFilter>("all");
  const [mapReady, setMapReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false); // manual refresh only (the 4s poll stays quiet)

  const mapRef = useRef<L.Map>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const items = useRef(new Map<string, HTMLElement>());
  const pendingOpen = useRef<(() => void) | null>(null);
  const deepLink = useRef(initial);
  const scrollToItem = useRef(false);

  const ordersById = useMemo(() => new Map<string, FleetOrder>((data?.orders ?? []).map((o) => [o.id, o])), [data]);
  const visibleOrders = useMemo(() => filterOrders(data?.orders ?? [], orderStatus, orderQ, lang), [data, orderStatus, orderQ, lang]);
  const visibleRiders = useMemo(
    () => filterRiders(data?.riders ?? [], riderStatus, riderQ, (id) => (id ? ordersById.get(id)?.code : undefined)),
    [data, riderStatus, riderQ, ordersById],
  );

  const counts = useMemo<Record<ChipKey, number> | null>(
    () =>
      data
        ? {
            online: data.riders.filter((r) => r.status === "online").length,
            busy: data.riders.filter((r) => r.status === "busy").length,
            active: data.orders.length,
            waiting: data.orders.filter((o) => o.status === "finding-rider").length,
          }
        : null,
    [data],
  );
  const activeChip: ChipKey | null =
    tab === "riders" && riderStatus === "online" ? "online" : tab === "riders" && riderStatus === "busy" ? "busy" : tab === "orders" && orderStatus === "finding-rider" ? "waiting" : null;

  /** Fly the map to an order (its whole route) or a rider, then open its popup. Map work only — no React state. */
  const flyTo = useCallback(
    (sel: Selection) => {
      const map = mapRef.current;
      if (!map || !data) return;
      const rider = sel.kind === "rider" ? data.riders.find((x) => x.id === sel.id) : undefined;
      const order = sel.kind === "order" ? data.orders.find((x) => x.id === sel.id) : undefined;
      if (!rider && !order) return;

      // Open the popup once the flight lands (Leaflet always ends a fly with "moveend").
      if (pendingOpen.current) map.off("moveend", pendingOpen.current);
      const open = () => {
        pendingOpen.current = null;
        // Orders: open on the pin lowest on screen, so the popup (which opens upwards) covers the
        // route instead of being pushed off the top and auto-panning the route out of view.
        const key = selKey(sel);
        let target = markers.current.get(key);
        let lowest = -Infinity;
        if (sel.kind === "order") {
          for (const [k, m] of markers.current) {
            if (k !== key && !k.startsWith(`${key}:`)) continue;
            const y = map.latLngToContainerPoint(m.getLatLng()).y;
            if (y > lowest) {
              lowest = y;
              target = m;
            }
          }
        }
        target?.openPopup();
      };
      pendingOpen.current = open;
      map.once("moveend", open);

      if (rider) {
        map.flyTo([rider.lat, rider.lng], Math.max(map.getZoom(), 15), { duration: 0.8 });
      } else if (order) {
        const pts: [number, number][] = [order.pickup, ...order.dropoffs].map((s) => [s.lat, s.lng]);
        const assigned = order.riderId ? data.riders.find((x) => x.id === order.riderId) : undefined;
        if (assigned) pts.push([assigned.lat, assigned.lng]);
        const compact = !isDesktop();
        // Leave room for the stat chips (top) and the legend (bottom) drawn over the map.
        map.flyToBounds(L.latLngBounds(pts), {
          paddingTopLeft: compact ? [32, 88] : [64, 110],
          paddingBottomRight: compact ? [32, 72] : [64, 150],
          maxZoom: 15,
          duration: 0.8,
        });
      }
    },
    [data],
  );

  // Deep link: focus once, when both the map and the data are ready.
  useEffect(() => {
    if (!mapReady || !data || !deepLink.current) return;
    const sel = deepLink.current;
    deepLink.current = null;
    flyTo(sel);
  }, [mapReady, data, flyTo]);

  // Marker clicked → bring the matching list item into view (desktop: the list is beside the map).
  useEffect(() => {
    if (!scrollToItem.current || !selected) return;
    scrollToItem.current = false;
    if (isDesktop()) items.current.get(selKey(selected))?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected, tab]);

  const pickFromList = (sel: Selection) => {
    setSelected(sel);
    mapRef.current?.closePopup();
    if (!isDesktop()) mapBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    flyTo(sel);
  };
  const pickFromMap = (sel: Selection) => {
    scrollToItem.current = true;
    setTab(sel.kind === "order" ? "orders" : "riders");
    setSelected(sel);
  };
  const onPopupClose = (sel: Selection) => setSelected((s) => (sameSel(s, sel) ? null : s));

  const pickChip = (k: ChipKey) => {
    if (k === "online" || k === "busy") {
      setTab("riders");
      setRiderStatus((s) => (s === k ? "all" : k));
    } else {
      setTab("orders");
      setOrderStatus((s) => (k === "waiting" && s !== "finding-rider" ? "finding-rider" : "all"));
    }
  };

  const registerMarker = useCallback((key: string, m: L.Marker | null) => {
    if (m) markers.current.set(key, m);
    else markers.current.delete(key);
  }, []);
  const registerItem = useCallback((key: string, el: HTMLElement | null) => {
    if (el) items.current.set(key, el);
    else items.current.delete(key);
  }, []);

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100dvh-8rem)] lg:min-h-[560px]">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{t("map.title")}</h1>
          <p className="mt-1 text-sm text-ink-3">{t("map.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <UpdatedPill updatedAt={fleet.dataUpdatedAt} error={fleet.isError} />
          <IconButton
            label={t("common.refresh")}
            variant="secondary"
            size="icon-sm"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              fleet.refetch().finally(() => setRefreshing(false));
            }}
          >
            <RefreshCw className={cn(refreshing && "animate-spin")} />
          </IconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
        <FleetPanel
          className="max-h-[640px] lg:max-h-none"
          tab={tab}
          onTab={setTab}
          orders={visibleOrders}
          riders={visibleRiders}
          totalOrders={data?.orders.length ?? 0}
          totalRiders={data?.riders.length ?? 0}
          ordersById={ordersById}
          orderQ={orderQ}
          onOrderQ={setOrderQ}
          orderStatus={orderStatus}
          onOrderStatus={setOrderStatus}
          riderQ={riderQ}
          onRiderQ={setRiderQ}
          riderStatus={riderStatus}
          onRiderStatus={setRiderStatus}
          selected={selected}
          onPick={pickFromList}
          registerItem={registerItem}
          loading={fleet.isLoading}
          error={fleet.isError && !data}
          onRetry={() => fleet.refetch()}
        />

        <div ref={mapBox} className="card relative order-first h-[62vh] min-h-[380px] overflow-hidden lg:order-none lg:h-auto lg:min-h-0">
          <BaseMap
            ref={mapRef}
            className="size-full"
            whenReady={() => setMapReady(true)}
            label={t("map.mapLabel")}
            overlay={
              <>
                <div className="pointer-events-none absolute inset-x-3 top-3 z-10">
                  <StatChips counts={counts} active={activeChip} onPick={pickChip} />
                </div>
                <MapLegend className="absolute start-3 bottom-3 z-10" />
                {fleet.isLoading && (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-surface/40 backdrop-blur-[1px]">
                    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium text-ink-2 shadow-pop">
                      <Spinner className="size-4" />
                      {t("map.loadingFleet")}
                    </span>
                  </div>
                )}
                {fleet.isError && !data && (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-surface/60 p-4 backdrop-blur-sm">
                    <div className="card w-full max-w-sm">
                      <ErrorState onRetry={() => fleet.refetch()} />
                    </div>
                  </div>
                )}
                {fleet.isError && data && (
                  <div className="absolute inset-x-3 top-20 z-10 flex justify-center">
                    <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-danger/20 bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger shadow-card">
                      {t("map.connectionLost")}
                      <Button size="xs" variant="ghost" onClick={() => fleet.refetch()}>
                        {t("common.retry")}
                      </Button>
                    </span>
                  </div>
                )}
              </>
            }
          >
            {data && (
              <FleetLayer
                orders={visibleOrders}
                riders={visibleRiders}
                ordersById={ordersById}
                selected={selected}
                onSelect={pickFromMap}
                onPopupClose={onPopupClose}
                registerMarker={registerMarker}
              />
            )}
          </BaseMap>
        </div>
      </div>
    </div>
  );
}
