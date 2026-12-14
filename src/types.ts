/* Domain model for the Kisani Urjaa farmer app. */

export type SceneKind =
  | 'paddy'
  | 'wheat'
  | 'mustard'
  | 'cotton'
  | 'soil'
  | 'harvest'
  | 'village'
  | 'workshop'
  | 'canal'
  | 'monsoon';

export type SceneTime = 'dawn' | 'morning' | 'day' | 'golden' | 'dusk' | 'overcast';

export interface SceneSpec {
  kind: SceneKind;
  seed: number;
  time?: SceneTime;
  /** Optional real photo. When present it replaces the illustration. */
  src?: string;
  alt?: string;
}

/* ---------- Content ---------- */

export type ContentKind = 'news' | 'article' | 'video';

export type Category =
  | 'announcements'
  | 'crop-care'
  | 'soil'
  | 'residue'
  | 'weather'
  | 'water'
  | 'machinery'
  | 'market';

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'tip'; title: string; text: string };

export interface Author {
  name: string;
  role: string;
}

export interface ContentItem {
  id: string;
  kind: ContentKind;
  title: string;
  summary: string;
  body: Block[];
  category: Category;
  publishedAt: string;
  author: Author;
  source?: { name: string; url?: string };
  scene: SceneSpec;
  gallery?: SceneSpec[];
  video?: { src: string; durationSec: number };
  featured?: boolean;
  /** Optional deep link into the app (e.g. an event this news item announces). */
  cta?: { label: string; to: string };
}

/* ---------- Events ---------- */

export type EventStatus = 'upcoming' | 'live' | 'completed';
export type Interest = 'interested' | 'not_interested';

export interface FarmEvent {
  id: string;
  title: string;
  summary: string;
  description: string[];
  topic: string;
  start: string;
  end: string;
  location: { name: string; village: string; district: string; mapsQuery: string };
  organizer: { name: string; role: string; phone: string };
  scene: SceneSpec;
  media?: SceneSpec[];
  agenda?: { time: string; title: string }[];
  bring?: string[];
  /** Set by the organiser when plans change. */
  state?: 'cancelled' | 'postponed';
  /** For a postponed event: the date it was first planned for. */
  postponedFrom?: string;
  cancelReason?: string;
  registration?: 'open' | 'closed' | 'full';
  seats?: { total: number; left: number };
  /** Past events: the farmer was marked present. */
  attended?: boolean;
}

/* ---------- Orders (FOM) ---------- */

export type OrderStatus = 'pending' | 'approved' | 'rejected';
export type QuantityUnit = 'kg' | 'MT';

export interface FomOrder {
  id: string;
  createdAt: string;
  quantity: number;
  unit: QuantityUnit;
  pricePerKg: number;
  shipping: number;
  status: OrderStatus;
  decidedAt?: string;
  dispatchDate?: string;
  rejectionReason?: string;
  deliveryInstructions?: string;
  adminNote?: string;
  /** "device" = created in this prototype and stored on this device only. */
  origin: 'server' | 'device';
}

/* ---------- Bookings ---------- */

/**
 * Booking statuses, as in the Kisani Urjaa app: requested (pending),
 * approved, in progress, completed, rejected, cancellation requested,
 * cancelled, and expired (the slot passed without a visit).
 */
export type BookingStatus = 'pending' | 'approved' | 'in_progress' | 'completed' | 'rejected' | 'cancellation_requested' | 'cancelled' | 'expired';

/** Work the operator does on a booking, each with its own status. */
export type BookingTask = 'Slashing' | 'Raking' | 'Baling' | 'Trolley';
export interface BookingOperation {
  task: BookingTask;
  status: 'pending' | 'in_progress' | 'done';
  /** Set when this task has its own operator; otherwise the booking's operator does it. */
  operator?: { name: string; phone: string };
  /** Day and time this operator comes, when it differs from the booking's visit. */
  visitDate?: string;
  slot?: string;
  slotEnd?: string;
}

export interface Booking {
  id: string;
  createdAt: string;
  landId: string;
  landName: string;
  crop: string;
  /** Crop variety, shown as "Cotton - AKH-081". */
  variety?: string;
  acres: number;
  date: string; // yyyy-mm-dd
  slot: string; // HH:mm, slot start
  /** Slot end, HH:mm. */
  slotEnd?: string;
  status: BookingStatus;
  requestedBy: { name: string; role: 'You' | 'Farm manager' | 'Admin' };
  /** Crop schedule for the booked crop. */
  sowingDate?: string;
  harvestDate?: string;
  /** Address of the booked land. */
  address?: Address;
  operator?: { name: string; phone: string };
  /** The operator's tasks on this booking, each with its status. */
  operations?: BookingOperation[];
  /** Day the operator is scheduled to visit. */
  visitDate?: string;
  rejectionReason?: string;
  /** Reason the farmer gave when asking to cancel. */
  cancellationReason?: string;
  notes?: string;
  decidedAt?: string;
  origin: 'server' | 'device';
}

/* ---------- Lands & crops ---------- */

export type Season = 'Kharif' | 'Rabi' | 'Zaid';

export interface Crop {
  id: string;
  name: string;
  variety: string;
  season: Season;
  areaAcres: number;
  sowingDate?: string;
  /** Expected (or actual) harvest date. */
  harvestDate?: string;
}

export interface Address {
  line: string;
  village: string;
  taluka: string;
  district: string;
  state: string;
  pincode: string;
}

export type AreaUnit = 'acre' | 'hectare' | 'guntha' | 'bigha';
/**
 * geofenced: the boundary was walked and mapped by the Kisani Didi.
 * geotagged: one location pin is saved, no boundary yet.
 * none: neither (not geofenced).
 */
export type GeoStatus = 'geofenced' | 'geotagged' | 'none';

export interface Land {
  id: string;
  name: string;
  /** Always stored in acres; areaValue/areaUnit keep what the farmer typed. */
  areaAcres: number;
  areaValue?: number;
  areaUnit?: AreaUnit;
  geo?: GeoStatus;
  coords?: { latitude: number; longitude: number };
  ownership: 'Owned' | 'Leased';
  active: boolean;
  scene: SceneSpec;
  address: Address;
  crops: Crop[];
}

/* ---------- Season records (forms) ---------- */

export interface RecordField {
  label: string;
  value: string;
  /** Emphasised totals. */
  total?: boolean;
  /** Plain-language explanation of how a value was calculated. */
  formula?: string;
}

export interface RecordSection {
  title: string;
  fields: RecordField[];
}

export interface StepEntry {
  id: string;
  date: string;
  sections: RecordSection[];
}

export type StepId =
  | 'land-preparation'
  | 'sowing'
  | 'intercultivation'
  | 'water'
  | 'nutrients'
  | 'pesticides'
  | 'harvest'
  | 'transport';

export interface FormStep {
  id: StepId;
  title: string;
  status: 'submitted' | 'pending';
  updatedBy?: string;
  updatedAt?: string;
  entries: StepEntry[];
}

export interface FormCycle {
  id: string;
  number: number;
  landId: string;
  landName: string;
  crop: { name: string; variety: string; season: string; areaAcres: number; sowingDate: string; harvestDate: string };
  steps: FormStep[];
}

/* ---------- Notifications ---------- */

export type NotificationCategory = 'booking' | 'order' | 'event' | 'form' | 'account';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  createdAt: string;
  link?: string;
}

/* ---------- People ---------- */

export interface Profile {
  /** Kisani Urjaa farmer ID, shown on the farmer's QR code, e.g. KU-F-10231. */
  farmerId?: string;
  name: string;
  username: string;
  phone: string;
  village: string;
  taluka: string;
  district: string;
  state: string;
  pincode: string;
  memberSince: string;
}

export interface KisaniDidi {
  /** Kisani Didi registration ID, shown as #KD00001. */
  id?: string;
  name: string;
  phone: string;
  area: string;
  languages: string[];
}

/* ---------- Machinery ---------- */

export interface Machinery {
  tractor: { count: number; brand: string; year: string; hp: string; driver: string; clutch: string; powerSteering: string };
  slasher: number;
  raker: number;
  baler: { count: number; model: string };
  trolley: { count: number; type: 'Manual' | 'Hydraulic'; capacityTonnes: string };
  harvester: number;
  pump: { count: number; capacityHp: string };
  others: string;
}

/* ---------- Weather ---------- */

export interface WeatherDay {
  date: string;
  code: number;
  maxC: number;
  minC: number;
  rainChance: number;
  /** Forecast rain total for the day in mm, when the source provides it. */
  rainMm?: number;
  /** Strongest wind expected that day in km/h, when the source provides it. */
  windMaxKph?: number;
  /** Snow total for the day in cm. */
  snowCm?: number;
  /** That day's midday and 9 PM readings, for the day's details. */
  dayReading?: WeatherReading;
  nightReading?: WeatherReading;
  /** Local times, HH:mm (24 h). */
  sunrise?: string;
  sunset?: string;
}

/** One reading: now, or tonight. Field names follow what WeatherAPI.com returns. */
export interface WeatherReading {
  tempC: number;
  feelsLikeC: number;
  code: number;
  /** The provider's own words for the condition, e.g. "Sunny". */
  conditionText?: string;
  humidity: number;
  windKph: number;
  rainChance: number;
  visibilityKm?: number;
  uv?: number;
  dewPointC?: number;
  /** Cloud cover, %. */
  cloud?: number;
  /** Wind direction in degrees, and as a compass point (e.g. "WNW"). */
  windDeg?: number;
  windDir?: string;
  gustKph?: number;
}

export interface WeatherHour {
  time: string;
  tempC: number;
  code: number;
  rainChance: number;
}

export interface Advisory {
  tone: 'good' | 'caution' | 'warning';
  title: string;
  text: string;
}

export interface Weather {
  source: 'live' | 'sample';
  locationName: string;
  updatedAt: string;
  /** Who supplied the forecast, for the attribution line. */
  provider?: 'WeatherAPI.com' | 'Open-Meteo' | 'Sample forecast';
  current: WeatherReading;
  /** Tonight's reading (9 PM), for the Day / Night switch. */
  night?: WeatherReading;
  daily: WeatherDay[];
  hourly: WeatherHour[];
  advisory: Advisory;
}
