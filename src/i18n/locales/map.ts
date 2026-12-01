// "map" namespace — live dispatch map. Use as t("map.key"). Keep en and ar keys in sync.
const map = {
  en: {
    title: "Live dispatch",
    subtitle: "Riders and active orders across Dubai, refreshed every few seconds.",
    mapLabel: "Live map of riders and active orders",
    updatedJustNow: "Updated just now",
    updatedAgo: "Updated {n}s ago",
    loadingFleet: "Loading live fleet…",
    connectionLost: "Live updates paused",

    // panel
    panelLabel: "Show",
    tabOrders: "Orders",
    tabRiders: "Riders",
    searchOrders: "Code, rider or area…",
    searchRiders: "Name or order code…",
    allStatuses: "All statuses",
    showingCount: "Showing {shown} of {total}",
    noOrdersTitle: "No active orders",
    noOrdersBody: "Orders in progress will show up here and on the map.",
    noRidersTitle: "No riders online",
    noRidersBody: "Riders appear here as soon as they go online.",
    waitingForRider: "Waiting for rider",

    // chips + legend
    chipOnline: "Online",
    chipBusy: "On delivery",
    chipActive: "Active orders",
    chipWaiting: "Waiting for rider",
    legendRiderRoute: "Rider heading to stop",

    // popups
    placedEta: "{time} · ETA {from}–{to} min",
    delivering: "Delivering",
    headingToPickup: "Heading to pickup in {zone}",
    headingToDropoff: "Heading to drop-off in {zone}",
    availableFor: "Ready for a new order",
    viewRider: "View rider",
  },
  ar: {
    title: "التوزيع المباشر",
    subtitle: "المناديب والطلبات النشطة في أنحاء دبي، تُحدَّث كل بضع ثوانٍ.",
    mapLabel: "خريطة مباشرة للمناديب والطلبات النشطة",
    updatedJustNow: "تم التحديث الآن",
    updatedAgo: "تم التحديث قبل {n} ث",
    loadingFleet: "جارٍ تحميل الأسطول المباشر…",
    connectionLost: "توقفت التحديثات المباشرة",

    panelLabel: "عرض",
    tabOrders: "الطلبات",
    tabRiders: "المناديب",
    searchOrders: "الرمز أو المندوب أو المنطقة…",
    searchRiders: "الاسم أو رمز الطلب…",
    allStatuses: "كل الحالات",
    showingCount: "عرض {shown} من {total}",
    noOrdersTitle: "لا توجد طلبات نشطة",
    noOrdersBody: "ستظهر الطلبات قيد التنفيذ هنا وعلى الخريطة.",
    noRidersTitle: "لا يوجد مناديب متصلون",
    noRidersBody: "يظهر المناديب هنا فور اتصالهم.",
    waitingForRider: "بانتظار مندوب",

    chipOnline: "متصلون",
    chipBusy: "في مهمة توصيل",
    chipActive: "طلبات نشطة",
    chipWaiting: "بانتظار مندوب",
    legendRiderRoute: "مسار المندوب إلى المحطة",

    placedEta: "{time} · الوصول خلال {from}–{to} دقيقة",
    delivering: "يوصّل الطلب",
    headingToPickup: "في الطريق إلى الاستلام في {zone}",
    headingToDropoff: "في الطريق إلى التسليم في {zone}",
    availableFor: "جاهز لطلب جديد",
    viewRider: "عرض المندوب",
  },
};

export default map;
