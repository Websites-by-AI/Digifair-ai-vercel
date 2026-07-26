/**
 * Real data for the Tehran International Permanent Fairground (iranfair.com).
 * Hall names, gates, amenities and transit info follow the official visitor
 * guide (iranfair.com/map). Positions are metres on a local grid whose origin
 * is «میدان تهران / میدان اصلی (استخر)», then projected to real lat/lon so the
 * same points can be shown on an actual OpenStreetMap view.
 */

export const VENUE = {
  name: "محل دائمی نمایشگاه‌های بین‌المللی تهران",
  address: "تهران، بزرگراه شهید چمران شمال، خیابان سئول، محله آرارات، منطقه ۳",
  phone: "۰۲۱-۲۱۹۱۲۹۶۰",
  site: "https://iranfair.com",
  lat: 35.7666,
  lon: 51.3936,
  stats: "۳۸ سالن نمایشگاهی · ۱۲۰٬۰۰۰ مترمربع فضای سرپوشیده · ۳۵٬۰۰۰ مترمربع فضای باز",
};

const M_PER_DEG_LAT = 111_320;
const M_PER_DEG_LON = 90_326; // 111320 * cos(35.7666°)

export function toLatLon(x: number, y: number): { lat: number; lon: number } {
  return {
    lat: VENUE.lat + y / M_PER_DEG_LAT,
    lon: VENUE.lon + x / M_PER_DEG_LON,
  };
}

export function osmEmbedUrl(lat: number, lon: number, delta = 0.0055): string {
  const bbox = [lon - delta, lat - delta / 2.2, lon + delta, lat + delta / 2.2]
    .map((n) => n.toFixed(5))
    .join("%2C");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
}

export function osmLinkUrl(lat: number, lon: number, zoom = 17): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=${zoom}/${lat}/${lon}`;
}

export function directionsUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}

/* ------------------------------------------------------------------ halls */

export type Hall = {
  id: string;
  label: string;
  /** metres from میدان اصلی (circle centre): +x = east, +y = north */
  x: number;
  y: number;
  w: number;
  h: number;
  zone: "west" | "north" | "central" | "south" | "east";
  /** rotation (deg) for arc halls hugging the main circle */
  rot?: number;
};

/**
 * Geometry traced from the official iranfair.com plan: the main circular
 * plaza with its pool, the ring road, arc halls hugging the circle and the
 * rectangular western block (38 / 41 / 40 / 35 …).
 */
export const HALLS: Hall[] = [
  // ---- arc halls around the main circle ----
  { id: "5",     label: "سالن ۵ (ملل)",        x: -185, y: -45,  w: 72, h: 52, zone: "central", rot: -72 },
  { id: "6",     label: "سالن ۶",               x: -112, y: -158, w: 78, h: 58, zone: "south",   rot: -30 },
  { id: "7",     label: "سالن ۷",               x: -16,  y: -198, w: 82, h: 56, zone: "south",   rot: -8 },
  { id: "27",    label: "سالن ۲۷",              x: 82,   y: -186, w: 92, h: 58, zone: "south",   rot: 16 },
  { id: "8-9",   label: "سالن ۸ و ۹",           x: 168,  y: -128, w: 108, h: 64, zone: "south",  rot: 42 },
  { id: "10-11", label: "سالن ۱۰ و ۱۱",         x: 210,  y: -28,  w: 95, h: 60, zone: "east",   rot: 78 },
  { id: "14-15", label: "سالن ۱۴ و ۱۵",         x: 196,  y: 82,   w: 92, h: 58, zone: "east",   rot: 102 },
  // ---- rectangular western block ----
  { id: "18-23", label: "سالن ۱۸ / ۱۹ / ۲۳",    x: -335, y: 255, w: 132, h: 50, zone: "north" },
  { id: "40",    label: "سالن ۴۰ (40F/40G)",    x: -152, y: 230, w: 118, h: 60, zone: "north" },
  { id: "41",    label: "سالن ۴۱ (41A/41B)",    x: -308, y: 176, w: 128, h: 82, zone: "west" },
  { id: "44",    label: "سالن ۴۴ (مبنا/خلیج فارس)", x: -494, y: 196, w: 104, h: 72, zone: "west" },
  { id: "38",    label: "سالن ۳۸",              x: -282, y: 56,  w: 178, h: 82, zone: "west" },
  { id: "38A",   label: "سالن ۳۸A",             x: -454, y: 74,  w: 82, h: 58, zone: "west" },
  { id: "38B",   label: "سالن ۳۸B",             x: -454, y: -6,  w: 82, h: 54, zone: "west" },
  { id: "31A",   label: "سالن ۳۱A",             x: -112, y: 68,  w: 88, h: 54, zone: "central" },
  { id: "31B",   label: "سالن ۳۱B",             x: -112, y: -12, w: 88, h: 50, zone: "central" },
  { id: "37",    label: "سالن ۳۷",              x: -484, y: -78, w: 88, h: 58, zone: "west" },
  { id: "35",    label: "سالن ۳۵",              x: -250, y: -74, w: 96, h: 62, zone: "central" },
  { id: "milad", label: "سالن میلاد",           x: -122, y: -238, w: 128, h: 72, zone: "south" },
];

/* ------------------------------------------------------------------ gates */

export type Gate = {
  id: string;
  name: string;
  x: number;
  y: number;
  desc: string;
  serves: string[];
};

export const GATES: Gate[] = [
  {
    id: "n",
    name: "درب شمالی",
    x: 60, y: 305,
    desc: "بزرگراه چمران به سمت چهارراه پارک‌وی، پل عابر پیاده نمایشگاه بین‌المللی",
    serves: ["14-15", "10-11", "18-23", "40"],
  },
  {
    id: "pw",
    name: "پارکینگ غربی",
    x: -565, y: 15,
    desc: "دسترسی مستقیم به سالن‌های ۳۷، ۳۸A و ۳۸B — خیابان یمن و رشید فضل‌الله",
    serves: ["37", "38A", "38B", "44"],
  },
  {
    id: "sw",
    name: "درب غربی",
    x: -548, y: -210,
    desc: "بزرگراه نیایش، خیابان سئول به سمت شمال، جاده اختصاصی نمایشگاه، ورودی اول",
    serves: ["35", "38", "40", "41", "44", "milad"],
  },
  {
    id: "s",
    name: "درب جنوبی (ورودی پارکینگ)",
    x: 32, y: -322,
    desc: "بزرگراه یادگار امام / نیایش — روبروی باشگاه انقلاب؛ تنها درب تردد خودرو",
    serves: ["7", "27", "6", "milad", "8-9"],
  },
];

/* -------------------------------------------------------------- amenities */

export type Amenity = {
  id: string;
  name: string;
  icon: string;
  x: number;
  y: number;
  desc: string;
};

export const AMENITIES: Amenity[] = [
  {
    id: "square",
    name: "میدان تهران",
    icon: "⛲",
    x: 0,
    y: 0,
    desc: "میدان اصلی نمایشگاه با استخر مرکزی — خودپرداز بانک‌های مختلف در محوطه باز",
  },
  {
    id: "mosque",
    name: "مسجد حضرت ابراهیم",
    icon: "🕌",
    x: -120,
    y: -130,
    desc: "ضلع جنوب غربی میدان اصلی (استخر)، جنب سالن‌های ۶ و ۲۷ — ۱۲۰۰ مترمربع",
  },
  {
    id: "info-w",
    name: "باجه اطلاع‌رسانی غرب",
    icon: "ℹ️",
    x: -500,
    y: -30,
    desc: "انتهای پارکینگ غربی، روبروی سالن ۳۷",
  },
  {
    id: "info-sw",
    name: "باجه اطلاع‌رسانی جنوب غربی",
    icon: "ℹ️",
    x: -215,
    y: 15,
    desc: "سالن ۴۱، روبروی سالن ۳۸ و ضلع شمالی سالن ۳۱A",
  },
  {
    id: "info-e",
    name: "باجه اطلاع‌رسانی شرق",
    icon: "ℹ️",
    x: 125,
    y: -105,
    desc: "جنوب غربی سالن ۵، روبروی ساختمان اداری شماره ۲",
  },
  {
    id: "info-s",
    name: "باجه اطلاع‌رسانی جنوب",
    icon: "ℹ️",
    x: 78,
    y: -250,
    desc: "جنب سالن شماره ۷",
  },
  {
    id: "police",
    name: "مرکز پلیس نمایشگاه",
    icon: "🚓",
    x: 90,
    y: -305,
    desc: "درب جنوبی، در جوار ساختمان گمرک",
  },
  {
    id: "food",
    name: "فودکورت و رستوران",
    icon: "🍽️",
    x: -165,
    y: 8,
    desc: "جنب سالن ۳۵ — غذای ایرانی، فست‌فود و چایخانه سنتی؛ ساعت ۱۱ تا ۱۶",
  },
  {
    id: "cafe",
    name: "کافه نمایشگاه",
    icon: "☕",
    x: 138,
    y: 38,
    desc: "ضلع شرقی میدان اصلی — قهوه تخصصی و میان‌وعده",
  },
  {
    id: "wc-w",
    name: "سرویس بهداشتی غرب",
    icon: "🚻",
    x: -392,
    y: -38,
    desc: "میان سالن‌های ۳۸B و ۳۷، نزدیک پارکینگ غربی",
  },
  {
    id: "wc-e",
    name: "سرویس بهداشتی شرق",
    icon: "🚻",
    x: 172,
    y: -62,
    desc: "جنب سالن ۱۰ و ۱۱، ضلع شرقی رینگ",
  },
  {
    id: "medical",
    name: "پست امداد و بهیاری",
    icon: "🚑",
    x: 62,
    y: -252,
    desc: "درب جنوبی، کنار مرکز پلیس — پزشک و آمبولانس مقیم",
  },
  {
    id: "baby",
    name: "اتاق مادر و کودک",
    icon: "🍼",
    x: 112,
    y: 58,
    desc: "ضلع شمال شرقی میدان اصلی، مجهز به شیردهی و تعویض",
  },
  {
    id: "conf",
    name: "سالن همایش و پنل‌ها",
    icon: "🎤",
    x: -58,
    y: 188,
    desc: "پنل‌های «بومی‌سازی کاتالیست» و «کربن‌زدایی» — جنب سالن ۴۰",
  },
  {
    id: "admin",
    name: "ساختمان اداری شماره ۲",
    icon: "🏢",
    x: 95,
    y: -45,
    desc: "میدان اصلی نمایشگاه (استخر)، خودپرداز بانک ملی شعبه نمایشگاه",
  },
];

/* ---------------------------------------------------------------- transit */

export const TRANSIT = [
  {
    icon: "🚇",
    title: "مترو تجریش (خط ۱)",
    detail: "نزدیک‌ترین ایستگاه مترو، حدود ۴٫۵ کیلومتر — ادامه مسیر با تاکسی یا اتوبوس",
  },
  {
    icon: "🚇",
    title: "مترو شهید حقانی (خط ۱)",
    detail: "حدود ۱۰ کیلومتر تا نمایشگاه — مناسب برای مسیرهای جنوب شهر",
  },
  {
    icon: "🚌",
    title: "ایستگاه BRT نمایشگاه بین‌المللی",
    detail: "روی بزرگراه چمران؛ از پل عابر پیاده به درب شمالی نمایشگاه متصل می‌شود",
  },
  {
    icon: "🚗",
    title: "پارکینگ‌ها",
    detail: "پارکینگ طبقاتی شمالی، پارکینگ غربی و پارکینگ جنوب غربی (ورودی خیابان سئول)",
  },
];

export const VISIT_HOURS =
  "شنبه ۱۰ تا ۱۸ · یکشنبه تا چهارشنبه ۹ تا ۱۹ · پنج‌شنبه ۱۰ تا ۱۶";

/* ----------------------------------------------------------------- booths */

export type Booth = {
  /** empty string = booth not yet registered by the organiser */
  code: string;
  company: string;
  hallId: string;
  category: string;
  contact: string;
  /** E.164 without "+" for wa.me links */
  whatsapp: string;
  /** telegram username without "@" */
  telegram: string;
  email: string;
  website: string;
  logo: string;
  tagline: string;
  desc?: string;
  /** representative products offered for online marketplaces */
  products: string[];
  /** offset in metres inside its hall */
  dx: number;
  dy: number;
};

export const BOOTHS: Booth[] = [
  {
    code: "A12",
    company: "پتروپالایش کیمیا",
    hallId: "38",
    category: "پالایش و پتروشیمی",
    contact: "۰۲۱-۸۸۷۷۴۵۰۰",
    whatsapp: "982188774500",
    telegram: "petropalayesh_kimia",
    email: "info@petropalayesh-kimia.ir",
    website: "https://petropalayesh-kimia.ir",
    logo: "🛢️",
    tagline: "کاتالیست هیدروکراکینگ و خدمات مهندسی EPC",
    products: ["کاتالیست گوگردزدایی", "پکیج تصفیه آب ترش", "سامانه پایش کیفیت خوراک"],
    dx: -45,
    dy: 12,
  },
  {
    code: "D04",
    company: "ابزار دقیق و اتوماسیون فرآیند پارس",
    hallId: "38A",
    category: "ابزار دقیق و اتوماسیون",
    contact: "۰۲۱-۴۴۹۸۷۶۵۴",
    whatsapp: "982144987654",
    telegram: "pars_automation",
    email: "support@parsautomation.ir",
    website: "https://parsautomation.ir",
    logo: "🎛️",
    tagline: "سیستم‌های کنترل DCS/ESD و پایش هوشمند",
    products: ["ترانسمیتر فشار", "سنسور دمای صنعتی", "ماژول پایش هوشمند پمپ"],
    dx: 15,
    dy: -8,
  },
  {
    code: "B07",
    company: "صنایع حفاری آریا دریل",
    hallId: "40",
    category: "حفاری و خدمات چاه",
    contact: "۰۶۱-۳۳۳۳۹۸۷۰",
    whatsapp: "986133339870",
    telegram: "ariadrill",
    email: "sales@ariadrill.ir",
    website: "https://ariadrill.ir",
    logo: "⛏️",
    tagline: "مته PDC و خدمات درون‌چاهی",
    products: ["مته حفاری PDC", "لوله جداری چاه", "سرویس سیمانکاری"],
    dx: -25,
    dy: 10,
  },
  {
    code: "C21",
    company: "توسعه انرژی پایدار خلیج فارس",
    hallId: "41",
    category: "انرژی تجدیدپذیر",
    contact: "۰۲۱-۲۲۶۶۱۱۹۰",
    whatsapp: "982122661190",
    telegram: "pgse_energy",
    email: "contact@pgse.ir",
    website: "https://pgse.ir",
    logo: "☀️",
    tagline: "نیروگاه خورشیدی صنعتی و کربن‌زدایی",
    products: ["پنل خورشیدی صنعتی", "اینورتر خورشیدی", "پکیج بازیافت گاز همراه"],
    dx: 30,
    dy: -15,
  },
  {
    code: "E15",
    company: "پتروشیمی جم",
    hallId: "38",
    category: "پتروشیمی و پلیمر",
    contact: "۰۲۱-۶۱۱۲۴۰۰",
    whatsapp: "982161124000",
    telegram: "jam_petro",
    email: "info@jampc.ir",
    website: "https://jampc.ir",
    logo: "🧪",
    tagline: "آروماتیک‌ها، بنزن و پلیمرهای مهندسی",
    products: ["گرانول پلی‌استایرن", "بنزن صنعتی", "پلیمر مهندسی"],
    dx: 55, dy: -22,
  },
  {
    code: "A20",
    company: "پتروشیمی مارون",
    hallId: "38",
    category: "پتروشیمی",
    contact: "۰۶۱-۵۲۲۲۳۰۰۰",
    whatsapp: "986152223000",
    telegram: "marun_petro",
    email: "info@marunpc.ir",
    website: "https://marunpc.ir",
    logo: "🏭",
    tagline: "اتیلن، پلی‌اتیلن سنگین و سبک",
    products: ["پلی‌اتیلن سنگین", "پلی‌اتیلن سبک", "گرانول PET"],
    dx: 60, dy: 24,
  },
  {
    code: "C09",
    company: "هلدینگ صنایع پتروشیمی خلیج فارس",
    hallId: "41",
    category: "هلدینگ پتروشیمی",
    contact: "۰۲۱-۸۱۱۶۲۰۰۰",
    whatsapp: "982181162000",
    telegram: "pgpic_holding",
    email: "info@pgpic.ir",
    website: "https://pgpic.ir",
    logo: "🌊",
    tagline: "بزرگ‌ترین هلدینگ پتروشیمی خاورمیانه",
    products: ["اوره پتروشیمی", "متانول", "آمونیاک"],
    dx: -40, dy: 18,
  },
  {
    code: "F02",
    company: "شرکت خطوط لوله و مخابرات نفت ایران",
    hallId: "37",
    category: "انتقال و خطوط لوله",
    contact: "۰۲-۲۲۸۲۴۰۰۰",
    whatsapp: "982122824000",
    telegram: "nitc_pipeline",
    email: "info@nitc-pipeline.ir",
    website: "https://nitc-pipeline.ir",
    logo: "📡",
    tagline: "شبکه سراسری انتقال نفت خام و مخابرات اختصاصی",
    products: ["اتصالات لوله فولادی", "کابل مخابراتی صنعتی", "تجهیزات پایانه"],
    dx: 10, dy: -12,
  },
  {
    code: "",
    company: "شرکت تناوب",
    hallId: "31A",
    category: "سایر گروه‌های کالایی و خدماتی",
    contact: "۰۲۱-۸۸۵۵۱۲۳۴",
    whatsapp: "982188551234",
    telegram: "tanawob_co",
    email: "info@tanawob.com",
    website: "https://tanawob.com",
    logo: "⚙️",
    tagline: "EPC نیروگاه، پالایشگاه و صنایع معدنی",
    products: ["اسکلت فلزی صنعتی", "خدمات EPC نیروگاه", "عایق‌کاری صنعتی"],
    desc: "در حوزه‌های نیروگاهی، نفت، گاز، پتروشیمی و صنایع معدنی؛ طراحی، تدارکات، اجرا و راه‌اندازی، عملیات ساختمانی و تأسیساتی، اسکلت فلزی، نصب تجهیزات مکانیکی، برقی و ابزاردقیق، رنگ، سندبلاست، عایق‌کاری و پیش‌راه‌اندازی واحدها.",
    dx: 0, dy: 0,
  },
  {
    code: "",
    company: "گروه صنعتی مپنا",
    hallId: "40",
    category: "تجهیزات نیروگاهی",
    contact: "۰۲۱-۸۸۷۷۶۰۰۰",
    whatsapp: "982188776000",
    telegram: "mapna_group",
    email: "info@mapna.com",
    website: "https://mapna.com",
    logo: "🔩",
    tagline: "توربین گازی، ژنراتور، لوکوموتیو و نیروگاه",
    products: ["توربین گازی", "ژنراتور صنعتی", "قطعات نیروگاهی"],
    dx: 0, dy: 0,
  },
  {
    code: "",
    company: "پژوهشگاه صنعت نفت",
    hallId: "31B",
    category: "پژوهش و فناوری",
    contact: "۰۲۱-۲۳۸۸۲۰۰۰",
    whatsapp: "982123882000",
    telegram: "ripi_ir",
    email: "info@ripi.ir",
    website: "https://ripi.ir",
    logo: "🔬",
    tagline: "فناوری‌های بالادستی و پایین‌دستی صنعت نفت",
    products: ["کیت آزمایشگاهی نفت", "کاتالیست تحقیقاتی", "افزودنی‌های حفاری"],
    dx: 0, dy: 0,
  },
  {
    code: "",
    company: "شرکت پایانه‌های نفتی ایران",
    hallId: "44",
    category: "پایانه‌های صادراتی",
    contact: "۰۲۱-۲۳۸۷۴۰۰۰",
    whatsapp: "982123874000",
    telegram: "iooc_terminals",
    email: "info@iotc.ir",
    website: "https://iotc.ir",
    logo: "🚢",
    tagline: "بارگیری و صادرات نفت خام در خارک و عسلویه",
    products: ["تجهیزات بارگیری اسکله", "شیلنگ‌های دریایی", "سیستم‌های اندازه‌گیری نفت"],
    dx: 0, dy: 0,
  },
];

export function hallOf(booth: Booth): Hall | undefined {
  return HALLS.find((h) => h.id === booth.hallId);
}

export function slug(text: string): string {
  return text.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase().replace(/^-|-$/g, "");
}

/** Stable place id — works whether or not a booth code exists. */
export function boothId(b: Booth): string {
  return `booth:${b.code || slug(b.company)}`;
}

/** Absolute site coordinates (metres) of an exhibitor. */
export function boothPoint(booth: Booth): { x: number; y: number } {
  const hall = hallOf(booth);
  if (!hall) return { x: 0, y: 0 };
  if (booth.code) return { x: hall.x + booth.dx, y: hall.y + booth.dy };
  // deterministic slot inside the category hall for unregistered booths
  let seed = 0;
  for (const ch of booth.company) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const fx = ((seed % 10) / 10 - 0.5) * 0.62;
  const fy = ((Math.floor(seed / 10) % 10) / 10 - 0.5) * 0.62;
  return { x: hall.x + fx * hall.w, y: hall.y + fy * hall.h };
}

/** Nearest gate + straight-line walking estimate. */
export function nearestGate(booth: Booth): { gate: Gate; meters: number; minutes: number } {
  const p = boothPoint(booth);
  let best = GATES[0];
  let bestD = Infinity;
  for (const g of GATES) {
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = g;
    }
  }
  const meters = Math.round((bestD * 1.25) / 10) * 10; // walking detour factor
  return { gate: best, meters, minutes: Math.max(1, Math.round(meters / 75)) };
}

/** Extract booth codes / hall ids mentioned in free text. */
export function detectBooths(...texts: string[]): Booth[] {
  const blob = texts.join(" ").toLowerCase();
  return BOOTHS.filter(
    (b) =>
      blob.includes(b.code.toLowerCase()) ||
      blob.includes(b.company) ||
      blob.includes(b.company.split(" ").slice(-2).join(" ")),
  );
}


/* ------------------------------------------------------ live booth stats */

export type BoothStats = {
  visitors: number;
  rating: number; // 0..5
  services: string[];
  /** hourly visitor curve, 09:00 → 20:00 */
  hourly: number[];
};

const BOOTH_STATS: Record<string, BoothStats> = {
  "پتروپالایش کیمیا": { visitors: 1840, rating: 4.6, services: ["برق سه‌فاز", "اینترنت اختصاصی", "ترجمه همزمان", "نظافت روزانه"], hourly: [20,45,90,140,165,120,60,95,150,170,110,40] },
  "صنایع حفاری آریا دریل": { visitors: 1265, rating: 4.3, services: ["برق سه‌فاز", "جرثقیل باربری", "نظافت روزانه"], hourly: [15,40,80,120,135,95,45,70,115,125,80,30] },
  "توسعه انرژی پایدار خلیج فارس": { visitors: 2210, rating: 4.8, services: ["برق سه‌فاز", "نمایشگر لمسی", "ترجمه همزمان", "پذیرایی VIP"], hourly: [30,60,120,180,210,150,80,120,190,205,130,50] },
  "ابزار دقیق و اتوماسیون فرآیند پارس": { visitors: 1520, rating: 4.5, services: ["اینترنت اختصاصی", "دموی زنده", "نظافت روزانه"], hourly: [18,50,95,130,150,105,55,85,140,155,95,35] },
  "پتروشیمی جم": { visitors: 1730, rating: 4.4, services: ["برق سه‌فاز", "پذیرایی", "نظافت روزانه"], hourly: [22,48,92,135,158,110,58,88,142,160,100,38] },
  "پتروشیمی مارون": { visitors: 980, rating: 4.1, services: ["برق سه‌فاز", "نظافت روزانه"], hourly: [12,32,68,95,110,78,40,60,100,108,70,25] },
  "هلدینگ صنایع پتروشیمی خلیج فارس": { visitors: 2650, rating: 4.7, services: ["غرفه‌سازی ویژه", "ترجمه همزمان", "پذیرایی VIP", "امنیت اختصاصی"], hourly: [35,70,140,205,240,170,90,135,210,230,150,60] },
  "شرکت خطوط لوله و مخابرات نفت ایران": { visitors: 760, rating: 4.0, services: ["اینترنت اختصاصی", "نظافت روزانه"], hourly: [10,26,55,78,88,62,32,48,82,90,58,20] },
  "شرکت تناوب": { visitors: 1120, rating: 4.2, services: ["برق سه‌فاز", "ماکت‌سازی", "نظافت روزانه"], hourly: [14,36,75,105,120,85,44,66,110,118,76,28] },
  "گروه صنعتی مپنا": { visitors: 2480, rating: 4.9, services: ["غرفه‌سازی ویژه", "دموی توربین", "ترجمه همزمان", "پذیرایی VIP"], hourly: [32,66,132,195,228,160,86,128,200,220,142,55] },
  "پژوهشگاه صنعت نفت": { visitors: 890, rating: 4.3, services: ["اینترنت اختصاصی", "سالن ارائه", "نظافت روزانه"], hourly: [11,30,62,88,100,72,36,55,94,102,66,22] },
  "شرکت پایانه‌های نفتی ایران": { visitors: 640, rating: 3.9, services: ["نظافت روزانه", "پذیرایی"], hourly: [8,22,46,66,75,54,27,41,70,76,49,17] },
};

export function boothStats(b: Booth): BoothStats {
  return (
    BOOTH_STATS[b.company] ?? {
      visitors: 500,
      rating: 4,
      services: ["نظافت روزانه"],
      hourly: [8,20,42,60,70,50,25,38,64,70,45,15],
    }
  );
}

export function hallCrowd(hallId: string): number {
  return BOOTHS.filter((b) => b.hallId === hallId).reduce((sum, b) => sum + boothStats(b).visitors, 0);
}

/* ------------------------------------------------- RAG → map place linking */

export type PlaceKind = "booth" | "hall" | "gate" | "amenity";

export type Place = {
  id: string;
  kind: PlaceKind;
  label: string;
  sub: string;
  /** site-grid metres */
  x: number;
  y: number;
  lat: number;
  lon: number;
  boothCode?: string;
  hallId?: string;
};

function place(
  id: string,
  kind: PlaceKind,
  label: string,
  sub: string,
  x: number,
  y: number,
  extra: Partial<Place> = {},
): Place {
  const geo = toLatLon(x, y);
  return { id, kind, label, sub, x, y, lat: geo.lat, lon: geo.lon, ...extra };
}

/** Every addressable point of interest the RAG can link an answer to. */
export function allPlaces(): Place[] {
  const out: Place[] = [];

  for (const b of BOOTHS) {
    const p = boothPoint(b);
    out.push(
      place(
        boothId(b),
        "booth",
        b.code ? `${b.company} — غرفه ${b.code}` : b.company,
        b.code ? hallOf(b)?.label ?? "" : `محل غرفه ثبت نشده — ${hallOf(b)?.label ?? ""}`,
        p.x,
        p.y,
        { boothCode: boothId(b), hallId: b.hallId },
      ),
    );
  }
  for (const h of HALLS) {
    out.push(place(`hall:${h.id}`, "hall", h.label, "سالن نمایشگاهی", h.x, h.y, { hallId: h.id }));
  }
  for (const g of GATES) {
    out.push(place(`gate:${g.id}`, "gate", g.name, g.desc, g.x, g.y));
  }
  for (const a of AMENITIES) {
    out.push(place(`amenity:${a.id}`, "amenity", `${a.icon} ${a.name}`, a.desc, a.x, a.y));
  }
  return out;
}

const HALL_ALIASES: Record<string, string[]> = {
  "38A": ["سالن ۳۸a", "سالن 38a", "۳۸a", "38a"],
  "38B": ["سالن ۳۸b", "سالن 38b", "۳۸b", "38b"],
  "38": ["سالن ۳۸", "سالن 38"],
  "37": ["سالن ۳۷", "سالن 37"],
  "40": ["سالن ۴۰", "سالن 40", "۴۰a"],
  "41": ["سالن ۴۱", "سالن 41", "۴۱a", "۴۱b"],
  "44": ["سالن ۴۴", "سالن 44", "خلیج فارس", "مبنا"],
  "35": ["سالن ۳۵", "سالن 35"],
  "31A": ["سالن ۳۱a", "۳۱a", "31a"],
  "31B": ["سالن ۳۱b", "۳۱b", "31b"],
  milad: ["سالن میلاد", "میلاد"],
  "27": ["سالن ۲۷", "سالن 27"],
  "6": ["سالن ۶", "سالن 6"],
  "7": ["سالن ۷", "سالن 7"],
  "8-9": ["سالن ۸", "سالن ۹", "سالن‌های ۸ و ۹"],
  "5": ["سالن ۵", "سالن ملل"],
  "18-23": ["سالن‌های ۱۸", "سالن ۱۸", "سالن ۲۳"],
  "10-11": ["سالن ۱۰", "سالن ۱۱"],
};

const GATE_ALIASES: Record<string, string[]> = {
  n: ["درب شمالی", "پل عابر", "چمران", "پارک وی"],
  pw: ["پارکینگ غربی", "پارکینگ طبقاتی", "یمن", "رشید فضل"],
  sw: ["درب غربی", "جنوب غربی", "سئول", "نیایش", "ورودی اول"],
  s: ["درب جنوبی", "درب اصلی", "انقلاب", "یادگار امام", "پارکینگ جنوبی"],
};

const AMENITY_ALIASES: Record<string, string[]> = {
  mosque: ["مسجد", "حضرت ابراهیم", "نماز", "نمازخانه"],
  square: ["میدان تهران", "خودپرداز", "عابر بانک", "atm"],
  admin: ["ساختمان اداری", "بانک ملی", "استخر"],
  police: ["پلیس", "گمرک", "امنیت"],
  "info-w": ["باجه اطلاع‌رسانی غرب", "پارکینگ غربی"],
  "info-sw": ["باجه اطلاع‌رسانی جنوب غربی"],
  "info-e": ["باجه اطلاع‌رسانی شرق"],
  "info-s": ["باجه اطلاع‌رسانی جنوب"],
  food: ["غذا", "رستوران", "فودکورت", "ناهار", "چایخانه"],
  cafe: ["کافه", "قهوه", "اسنک"],
  "wc-w": ["سرویس بهداشتی", "دستشویی", "بهداشتی"],
  "wc-e": ["سرویس بهداشتی شرق"],
  medical: ["اورژانس", "پزشکی", "بهیاری", "درمان", "آمبولانس"],
  baby: ["مادر و کودک", "شیردهی", "کودک"],
  conf: ["همایش", "کنفرانس", "سمینار", "پنل"],
};

/**
 * Link a RAG result to concrete points on the exhibition map.
 *
 * Weighting matters: a place named in the *question* is what the user asked
 * about, a place named in the *answer* is what the model replied, and a place
 * that only appears in a retrieved chunk is weak evidence (a single chunk may
 * list every hall in the venue). Only strong matches are pinned.
 */
export function resolvePlaces(
  question: string,
  answerText: string,
  sourceText = "",
): Place[] {
  const q = question.toLowerCase();
  const a = answerText.toLowerCase();
  const s = sourceText.toLowerCase();
  const byId = new Map(allPlaces().map((p) => [p.id, p]));
  const scores = new Map<string, number>();

  const bump = (id: string, aliases: string[]) => {
    if (!byId.has(id)) return;
    const hit = (text: string) => aliases.some((x) => x && text.includes(x.toLowerCase()));
    let score = 0;
    if (hit(q)) score += 5;
    if (hit(a)) score += 3;
    if (hit(s)) score += 1;
    if (score > 0) scores.set(id, (scores.get(id) ?? 0) + score);
  };

  const COMMON = new Set(["شرکت", "صنایع", "گروه", "ایران", "ملی", "هلدینگ", "پژوهشگاه"]);
  for (const b of BOOTHS) {
    bump(boothId(b), [
      ...(b.code ? [b.code] : []),
      b.company,
      b.company.split(" ").slice(-2).join(" "),
      ...b.company.split(" ").filter((t) => t.length >= 4 && !COMMON.has(t)),
    ]);
  }
  for (const [hallId, aliases] of Object.entries(HALL_ALIASES)) {
    bump(`hall:${hallId}`, aliases);
  }
  for (const [gateId, aliases] of Object.entries(GATE_ALIASES)) {
    bump(`gate:${gateId}`, aliases);
  }
  for (const [amenityId, aliases] of Object.entries(AMENITY_ALIASES)) {
    bump(`amenity:${amenityId}`, aliases);
  }

  // a booth implies its hall — drop the hall pin unless the hall itself was
  // the stronger match (e.g. the user literally asked about «سالن ۴۱»)
  for (const [id, v] of [...scores]) {
    if (!id.startsWith("booth:")) continue;
    const b = BOOTHS.find((x) => x.code === id.slice(6));
    if (!b) continue;
    const hallId = `hall:${b.hallId}`;
    const hv = scores.get(hallId);
    if (hv !== undefined && hv <= v) scores.delete(hallId);
  }

  const ranked = [...scores.entries()].sort((x, y) => y[1] - x[1]);
  if (ranked.length === 0) return [];

  // keep only what is clearly relevant relative to the best match, so a chunk
  // that happens to list every hall does not pin the whole fairground
  const top = ranked[0][1];
  const cutoff = Math.max(3, top * 0.75);
  // no place was named in the question or the answer → nothing to pin
  const chosen = ranked.filter(([, v]) => v >= cutoff && v >= 3).slice(0, 4);

  const order: Record<PlaceKind, number> = { booth: 0, hall: 1, amenity: 2, gate: 3 };
  return chosen
    .map(([id]) => byId.get(id))
    .filter((p): p is Place => Boolean(p))
    .sort((p1, p2) => order[p1.kind] - order[p2.kind]);
}

/* --------------------------------------------------- share / contact links */

export const KIND_EMOJI: Record<PlaceKind, string> = {
  booth: "🏢",
  hall: "🏛️",
  gate: "🚪",
  amenity: "📌",
};

/** A ready-to-send Persian message describing a place + how to reach it. */
export function shareMessage(p: {
  label: string;
  sub: string;
  lat: number;
  lon: number;
  gate?: string;
  meters?: number;
  minutes?: number;
}): string {
  const lines = [
    `📍 ${p.label}`,
    p.sub ? `ℹ️ ${p.sub}` : "",
    `🏛️ ${VENUE.name}`,
    p.gate ? `🚪 نزدیک‌ترین درب: ${p.gate}` : "",
    p.meters ? `🚶 حدود ${p.meters} متر (~${p.minutes} دقیقه پیاده)` : "",
    `🗺️ ${directionsUrl(p.lat, p.lon)}`,
  ];
  return lines.filter(Boolean).join("\n");
}

export function whatsappShare(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function whatsappChat(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function telegramShare(url: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

export function telegramChat(username: string): string {
  return `https://t.me/${username}`;
}

/* ------------------------------------------------------------ marketplaces */

export const MARKETPLACES = {
  amazon: {
    name: "آمازون",
    color: "#FF9900",
    sellerUrl: "https://sell.amazon.com",
    searchUrl: (q: string) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}`,
  },
  digikala: {
    name: "دیجی‌کالا",
    color: "#ef4056",
    sellerUrl: "https://seller.digikala.com",
    searchUrl: (q: string) => `https://www.digikala.com/search/?q=${encodeURIComponent(q)}`,
  },
} as const;

/** Walking guidance from the nearest gate to any place. */
export function routeTo(p: { x: number; y: number }): {
  gate: Gate;
  meters: number;
  minutes: number;
} {
  let best = GATES[0];
  let bestD = Infinity;
  for (const g of GATES) {
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = g;
    }
  }
  const meters = Math.round((bestD * 1.25) / 10) * 10;
  return { gate: best, meters, minutes: Math.max(1, Math.round(meters / 75)) };
}

/* ----------------------------------------------------- site plan geometry */

export const PLAN = {
  minX: -610,
  maxX: 330,
  minY: -360,
  maxY: 340,
};

/** Four rotated corners of a hall footprint (site metres, CCW). */
export function hallCorners(h: Hall): { x: number; y: number }[] {
  const rad = ((h.rot ?? 0) * Math.PI) / 180;
  const c = Math.cos(rad);
  const sn = Math.sin(rad);
  return [
    [-h.w / 2, -h.h / 2],
    [h.w / 2, -h.h / 2],
    [h.w / 2, h.h / 2],
    [-h.w / 2, h.h / 2],
  ].map(([dx, dy]) => ({ x: h.x + dx * c - dy * sn, y: h.y + dx * sn + dy * c }));
}

/** Convert site metres to SVG units (viewBox 0 0 840 700, y flipped). */
export function toSvg(x: number, y: number): { x: number; y: number } {
  return { x: x - PLAN.minX, y: PLAN.maxY - y };
}

/* ----------------------------------------- real-data hall normalisation */

const HALL_MAP: Record<string, string> = {
  "8": "8-9", "9": "8-9", "10": "10-11", "11": "10-11",
  "14": "14-15", "15": "14-15", "18": "18-23", "19": "18-23",
  "20": "18-23", "21": "18-23", "22": "18-23", "23": "18-23",
  "44A": "44", "44B": "44", "43": "44",
  "25A": "milad", "25B": "milad", "25C": "milad",
};

/** Map a hall code from the real XLSX onto a hall that exists on our plan. */
export function mapHallId(hall: string): string | undefined {
  const h = hall.trim();
  if (!h || /open/i.test(h)) return undefined;
  if (HALLS.some((x) => x.id === h)) return h;
  return HALL_MAP[h];
}

/* ------------------------------------------------------------------ events */

export type ExpoEvent = {
  time: string;
  title: string;
  hallId: string;
  speaker?: string;
  kind: "panel" | "ceremony" | "demo" | "tour";
};

export const EVENTS: ExpoEvent[] = [
  { time: "۱۰:۳۰", title: "آیین افتتاحیه و نطق ویژه دبیر نمایشگاه", hallId: "conf", speaker: "دبیرخانه نمایشگاه", kind: "ceremony" },
  { time: "۱۲:۰۰", title: "پنل تخصصی بومی‌سازی کاتالیست‌های پالایشی", hallId: "conf", speaker: "پتروپالایش کیمیا", kind: "panel" },
  { time: "۱۴:۳۰", title: "پنل کربن‌زدایی و بازیافت گاز همراه", hallId: "conf", speaker: "توسعه انرژی پایدار خلیج فارس", kind: "panel" },
  { time: "۱۶:۰۰", title: "رونمایی مته PDC هشت‌پره بومی", hallId: "40", speaker: "صنایع حفاری آریا دریل", kind: "demo" },
  { time: "۱۷:۰۰", title: "دموی زنده توربین گازی کلاس E", hallId: "40", speaker: "گروه صنعتی مپنا", kind: "demo" },
  { time: "۱۷:۳۰", title: "تور راهنمای سالن‌های ۳۸ و ۴۱", hallId: "38", kind: "tour" },
];

export const EVENT_KIND: Record<ExpoEvent["kind"], { label: string; color: string }> = {
  ceremony: { label: "آیین", color: "#f59e0b" },
  panel: { label: "پنل", color: "#38bdf8" },
  demo: { label: "رونمایی", color: "#10b981" },
  tour: { label: "تور", color: "#c084fc" },
};
