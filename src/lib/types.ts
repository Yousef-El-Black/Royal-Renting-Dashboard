// What the server answers with. The full list is in its docs/API.md.

// Arabic, English and any other language the app offers.
export type LocalText = { ar: string; en: string; [language: string]: string };

export type Page<Key extends string, Item> = {
  total: number;
  page: number;
  pages: number;
} & { [key in Key]: Item[] };

export type Permission =
  | "bookings:manage"
  | "refunds:approve"
  | "doorCodes:create"
  | "ids:review"
  | "payments:view"
  | "listings:edit"
  | "content:edit"
  | "settings:manage";

export type Staff = {
  id: string;
  name: string;
  email: string;
  role: string;
  roleName: string | null;
  permissions: Permission[];
  status: "invited" | "active" | "disabled";
  lastSignInAt: string | null;
};
export type Role = {
  role: string;
  name: string | null;
  permissions: Permission[];
};

export type PaymentMethod =
  "card" | "wallet" | "cash" | "bank_transfer" | "instapay";
export type Activity = { type: string; at: string; staffName?: string };
export type Refund = {
  number: string;
  amount: number;
  status: "pending" | "done";
  createdAt: string;
  doneAt: string | null;
};
export type Cancellation = {
  free: boolean;
  freeUntil: string;
  amountPaid: number;
  cancellationFee: number;
  refundAmount: number;
  autoRefund: boolean;
};

export type BookingStage =
  | "awaiting_payment"
  | "cancelled"
  | "expired"
  | "completed"
  | "departs_today"
  | "arrives_today"
  | "staying"
  | "confirmed";
export type Change = {
  _id: string;
  type: "extend" | "dates" | "cancel";
  status: "pending" | "awaiting_payment" | "applied" | "declined" | "expired";
  checkIn?: string;
  checkOut?: string;
  nightCount: number;
  difference: number;
  reason?: string;
  declineReason?: string;
  payUntil?: string;
  createdAt: string;
};
export type Booking = {
  _id: string;
  number: string;
  status: "awaiting_payment" | "confirmed" | "cancelled" | "expired";
  stage: BookingStage;
  apartment: { _id: string; title: string; cover: string | null };
  checkIn: string;
  checkOut: string;
  checkInTime: string;
  checkOutTime: string;
  nightCount: number;
  adults: number;
  children: number;
  total: number;
  paymentMethod: PaymentMethod | null;
  payUntil: string | null;
  openChange: Change | null;
  source: "app" | "staff";
  guestId: string | null;
  guestName: string;
  guestPhone: string;
  // Null for guests without an account, who can't upload an ID.
  idStatus?: IdStatus | null;
};
export type BookingDetails = Booking & {
  nights: { date: string; price: number }[];
  serviceFee: number;
  amountPaid: number;
  refunds: Refund[];
  cancelledAt: string | null;
  cancelReason: string | null;
  cancellationFee: number | null;
  guestEmail: string;
  doorCode: { code: string; validFrom: string; validUntil: string } | null;
  wifiName: string;
  guideAvailableAt: string;
  guideOpenedAt: string | null;
  activity: Activity[];
  createdAt: string;
  cancellation?: Cancellation | null;
};
export type ChangeRequest = Change & { booking: Booking | null };

export type CarStage =
  | "awaiting_payment"
  | "cancelled"
  | "expired"
  | "completed"
  | "needs_driver"
  | "in_progress"
  | "confirmed";
type Place = { type: "apartment" | "airport" | "address"; text: string };
export type CarBooking = {
  _id: string;
  number: string;
  status: Booking["status"];
  stage: CarStage;
  car: {
    _id: string;
    name: string;
    seats: number | null;
    cover: string | null;
  };
  service: "with_driver" | "self_drive";
  pickUpAt: string;
  dropOffAt: string;
  from: Place;
  to: Place;
  days: number;
  dayPrice: number;
  airportFee: number;
  total: number;
  amountPaid: number;
  paymentMethod: PaymentMethod | null;
  payUntil: string | null;
  refunds: Refund[];
  cancelledAt: string | null;
  cancellationFee: number | null;
  source: "app" | "staff";
  guestId: string | null;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  apartmentBooking: { _id: string; number?: string } | null;
  driver: { _id: string; name: string; phone: string } | null;
  plate: string;
  sendDetailsAutomatically: boolean;
  detailsSentAt: string | null;
  cancelReason: string | null;
  cancelRequest: {
    status: "pending" | "approved" | "declined";
    reason: string | null;
    cancellationFee: number;
    requestedAt: string;
    declineReason: string | null;
  } | null;
  activity: Activity[];
  createdAt: string;
  cancellation?: Cancellation | null;
};
export type TripDriver = {
  _id: string;
  name: string;
  phone: string;
  rating: number | null;
  status: "assigned" | "busy" | "licence_expires" | "available";
};

export type CalendarEntry = {
  type: "booking" | "change" | "block";
  _id: string;
  from: string;
  to: string;
  status: string;
  label: string;
  bookingId?: string;
};
export type Calendar = {
  from: string;
  to: string;
  apartments: {
    _id: string;
    title: string;
    areaName: string | null;
    cover: string | null;
    entries: CalendarEntry[];
  }[];
};
export type BlockReason =
  "maintenance" | "website_booking" | "owner_stay" | "other";

export type Room = "living_room" | "bedroom" | "kitchen" | "bathroom" | "other";
export type Photo = {
  imageId: string;
  url: string;
  room: Room;
  caption?: LocalText;
};
export type Season = {
  name: string;
  from: string;
  to: string;
  price: number;
  weekendPrice?: number | null;
};
export type ApartmentDetail = {
  lang: string;
  title?: string;
  about?: string;
  address: string;
  rules: string[];
};
export type Apartment = {
  _id: string;
  longitude: number;
  latitude: number;
  area: number;
  areaId?: string;
  guestCapacity: number;
  baths: number;
  bedrooms: number;
  price: number;
  weekendPrice?: number | null;
  weekendNights: number[];
  minStay: number;
  seasonalPrices: Season[];
  photos: Photo[];
  amenityIds: string[];
  details: ApartmentDetail[];
  checkInGuide?: {
    enabled: boolean;
    wifiName: string;
    wifiPassword: string;
    checkInTime?: string | null;
    checkOutTime?: string | null;
    sendHoursBefore?: number | null;
  };
  visible: boolean;
  featured: boolean;
  guestFavourite: boolean;
  bookingsPaused: boolean;
  ratingAverage: number;
  ratingCount: number;
  updatedAt: string;
  // Changes that aren't in the app yet. The list has no "apartment" in it.
  draft?: { savedBy: string; savedAt: string; apartment?: Apartment } | null;
};

export type Area = {
  _id: string;
  name: LocalText;
  city: LocalText;
  visible: boolean;
  sortOrder: number;
  apartmentCount: number;
};
export type Amenity = {
  _id: string;
  name: LocalText;
  icon?: string;
  visible: boolean;
  sortOrder: number;
};
export type CarType = {
  _id: string;
  name: LocalText;
  visible: boolean;
  sortOrder: number;
};
export type Car = {
  _id: string;
  name: LocalText;
  description?: LocalText;
  color?: LocalText;
  typeId: string;
  modelYear: number;
  seats: number;
  gearbox: "automatic" | "manual";
  airConditioning: boolean;
  plate: string;
  priceWithDriver?: number | null;
  priceSelfDrive?: number | null;
  includes: LocalText[];
  photos: { imageId: string; url: string }[];
  visible: boolean;
  withGuestNow: boolean;
  bookingsThisMonth: number;
};
export type CarBlock = {
  _id: string;
  from: string;
  to: string;
  reason: "maintenance" | "outside_booking" | "other";
  note: string;
};
export type Driver = {
  _id: string;
  name: string;
  phone: string;
  licenceValidUntil: string;
  rating?: number | null;
  active: boolean;
  tripsThisMonth: number;
  status: "on_trip" | "available" | "inactive";
};

export type IdStatus = "pending" | "accepted" | "declined" | "not_uploaded";
export type Guest = {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  language: string;
  photo: string | null;
  signInMethod: string;
  status: "active" | "blocked";
  lastSeenAt: string | null;
  createdAt: string;
};
export type GuestRow = Guest & {
  bookings: number;
  totalPaid: number;
  idStatus: IdStatus;
};
export type GuestProfile = Guest & {
  notes: string;
  id: {
    status: IdStatus;
    type: "national_id" | "passport" | null;
    uploadedAt: string | null;
    declineReason: string | null;
  };
  stats: {
    totalPaid: number;
    bookings: number;
    apartmentBookings: number;
    nights: number;
    averageStay: number;
    averageRating: number | null;
    reviews: number;
  };
  bookings: Booking[];
  carBookings: CarBooking[];
  favorites: { _id: string; title: string; price: number }[];
};
export type IdDocument = {
  _id: string;
  guestId: string;
  guestName: string;
  type: "national_id" | "passport";
  status: "pending" | "accepted" | "declined";
  sides: ("front" | "back")[];
  declineReason: string | null;
  uploadedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  nextStay: {
    bookingId: string;
    number: string;
    guestName: string;
    checkIn: string;
    apartmentTitle: LocalText;
  } | null;
};
export type Review = {
  _id: string;
  bookingId: string;
  apartmentId: string;
  apartmentTitle: LocalText;
  guestId: string;
  guestName: string;
  rating: number;
  liked: string[];
  text: string;
  photos: string[];
  reply: string;
  status: "pending" | "published" | "hidden";
  createdAt: string;
};

export type Transaction = {
  _id: string | null;
  number: string | null;
  kind: "payment" | "refund" | "awaiting";
  status: "successful" | "pending" | "refund_pending" | "refunded";
  amount: number;
  method: PaymentMethod | null;
  at: string;
  bookingType: "apartment" | "car";
  bookingId: string;
  bookingNumber: string;
  guestName: string;
  unit: string;
};
type Total = { amount: number; count: number };
export type PaymentStats = {
  collected: Total;
  refunded: Total;
  netRevenue: number;
  awaitingApproval: Total;
  refundsToSend: Total;
};

export type Overview = {
  today: string;
  revenue: { total: number; apartments: number; cars: number } | null;
  monthlyRevenue: { month: string; total: number }[] | null;
  bookings: { total: number; apartments: number; cars: number };
  occupancy: number;
  guests: { total: number; newThisMonth: number };
  needsAction: {
    changeRequests: number;
    carCancellations: number;
    idDocuments: number;
    carsWithoutDriver: { count: number; nextPickUpAt: string | null };
    reviews: number;
  };
  arrivingToday: Booking[] | null;
  departingToday: Booking[] | null;
  latestBookings:
    | (({ type: "apartment" } & Booking) | ({ type: "car" } & CarBooking))[]
    | null;
};
export type Report = {
  // "to" is the day after the last one.
  period: { from: string; to: string };
  previousPeriod: { from: string; to: string };
  netRevenue: number;
  previousNetRevenue: number;
  apartmentBookings: number;
  carBookings: number;
  nightsBooked: number;
  averageNightlyRate: number;
  averageStay: number;
  revenueBySource: {
    type: "cars" | "area" | "other";
    areaId: string | null;
    name: string | null;
    amount: number;
  }[];
  paymentMethods: {
    method: PaymentMethod | null;
    amount: number;
    percent: number;
  }[];
  funnel: {
    step: "opened" | "viewed" | "started" | "paid";
    count: number;
    percent: number | null;
  }[];
  devices: { ios: number; android: number };
};

export type HomeSection = {
  key:
    | "upcoming_stay"
    | "quick_search"
    | "areas_bar"
    | "cars_banner"
    | "top_picks"
    | "near_you";
  visible: boolean;
  title: LocalText;
  description: LocalText;
  opens: "cars" | "search" | "favorites" | "none";
  showFrom: string | null;
  showUntil: string | null;
};
export type WelcomeScreen = {
  visible: boolean;
  title: LocalText;
  description: LocalText;
  imageId: string | null;
};
export type EmptyScreen = {
  key: "no_results" | "no_bookings" | "no_favorites" | "no_internet";
  title: LocalText;
  description: LocalText;
};
export type SearchSettings = {
  price: { on: boolean; min: number; max: number };
  bedrooms: boolean;
  amenities: boolean;
  rating: boolean;
  defaultOrder: "recommended" | "price_asc" | "price_desc" | "rating";
};
export type HouseRule = { visible: boolean; text: LocalText };
export type FaqSection =
  "booking" | "payment" | "check_in" | "cars" | "account";
export type Question = {
  visible: boolean;
  section: FaqSection;
  question: LocalText;
  answer: LocalText;
};
export type Policies = {
  askToAcceptAgain: boolean;
  items: {
    key: string;
    title: LocalText;
    body: LocalText;
    updatedAt?: string | null;
  }[];
};
export type Identity = {
  logoOnLight: { imageId: string | null };
  logoOnDark: { imageId: string | null };
  colours: Record<
    "primary" | "background" | "surfaces" | "accent" | "secondaryText",
    string
  >;
  splash: { text: LocalText; seconds: number };
  whatsappButton: boolean;
  apartmentBadges: boolean;
  welcomeScreens: boolean;
};
export type Settings = {
  contact: {
    whatsapp: string;
    phone: string;
    email: string;
    address: LocalText;
  };
  languages: Record<string, boolean>;
  signIn: {
    google: false;
    apple: false;
    emailCode: true;
    browseWithoutAccount: boolean;
  };
  payments: { cards: boolean; wallets: boolean; saveCard: boolean };
  version: { ios: string; android: string; required: boolean };
  maintenance: { on: boolean; message: LocalText };
};
export type Messaging = {
  senderName: string;
  replyTo: string;
  whatsapp: { on: boolean; message: LocalText };
};
export type ContentByKey = {
  home: HomeSection[];
  welcome: WelcomeScreen[];
  emptyScreens: EmptyScreen[];
  search: SearchSettings;
  houseRules: HouseRule[];
  faq: Question[];
  policies: Policies;
  identity: Identity;
  settings: Settings;
  messaging: Messaging;
};
export type ContentKey = keyof ContentByKey;
export type Content<K extends ContentKey> = {
  key: K;
  content: ContentByKey[K];
  published: ContentByKey[K];
  hasDraft: boolean;
  draftBy: string | null;
  draftAt: string | null;
  publishedBy: string | null;
  publishedAt: string | null;
  connected?: { paymob: boolean; google: boolean; apple: boolean };
};

export type AppText = {
  ar: string;
  en: string;
  key: string;
  section: string;
  name: string;
  place: string;
  original: LocalText;
  status: "edited" | "linked" | "published";
  [language: string]: string | LocalText;
};
export type AppTexts = Page<"texts", AppText> & {
  sections: { key: string; count: number }[];
  waitingToPublish: number;
};

export type Rules = {
  checkInTime: string;
  checkOutTime: string;
  earlyCheckIn: "on_request" | "not_available";
  lateCheckOut: "on_request" | "not_available";
  guideHoursBefore: number;
  minStay: number;
  maxStay: number;
  maxDaysAhead: number;
  paymentMinutes: number;
  serviceFee: number;
  freeCancelHours: number;
  lateCancelNights: number;
  autoRefund: boolean;
  refundDaysFrom: number;
  refundDaysTo: number;
  changeHours: number;
  extendUntilTime: string;
  autoApproveExtensions: boolean;
  requireId: boolean;
  idReviewHours: number;
  supportFrom: string;
  supportTo: string;
  autoPublishReviews: boolean;
  arrivalReminderHours: number[];
  checkoutReminderTime: string;
  reviewRequestDays: number;
  carMinDays: number;
  carHoursFrom: string;
  carHoursTo: string;
  airportFee: number;
  driverDetailsHours: number;
  carFreeCancelHours: number;
  carLateCancelDays: number;
};
export type RuleChange = {
  _id: string;
  at: string;
  staffName: string;
  changes: { rule: keyof Rules; from: unknown; to: unknown }[];
};
export type RuleException = {
  _id: string;
  title: string;
  rules: Partial<
    Pick<Rules, "checkInTime" | "checkOutTime" | "guideHoursBefore" | "minStay">
  >;
};

export type Message = {
  key: string;
  group: string;
  variables: string[];
  app: { on: boolean; title: LocalText; body: LocalText } | null;
  email: { on: boolean; subject: LocalText; body: LocalText } | null;
};
export type Campaign = {
  _id: string;
  title: LocalText;
  body: LocalText;
  audience: "offers" | "upcoming" | "selected";
  sendAt: string;
  status: "scheduled" | "sending" | "sent" | "cancelled";
  sentCount: number;
  createdBy: string;
};
export type Language = {
  code: string;
  name: string;
  englishName: string;
  direction: "rtl" | "ltr";
};
