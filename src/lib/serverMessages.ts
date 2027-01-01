import { currentLanguage } from "./language";

// The server explains errors in English. These are the ones staff can meet.
const ARABIC: Record<string, string> = {
  "VITE_API_URL is not set":
    "عنوان السيرفر غير مضبوط. أضف VITE_API_URL ثم انشر الداشبورد من جديد",
  "Can't reach the server":
    "تعذر الاتصال بالسيرفر. تحقق من الإنترنت وحاول مرة أخرى",
  "Something went wrong": "حدث خطأ. حاول مرة أخرى",
  "Please check the highlighted fields": "راجع البيانات المدخلة",
  "Not found": "غير موجود",
  "Too many requests. Please try again later":
    "محاولات كثيرة. حاول مرة أخرى بعد قليل",
  "Too many attempts. Please try again later":
    "محاولات كثيرة. حاول مرة أخرى بعد قليل",
  "The photo must be 10 MB or smaller": "أقصى حجم للصورة 10 ميجابايت",
  "This file is not a photo we can read": "هذا الملف ليس صورة يمكن قراءتها",
  "Incorrect email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  "Incorrect code": "الرمز غير صحيح",
  "Code expired. Please request a new one":
    "انتهت صلاحية الرمز. اطلب رمزًا جديدًا",
  "Please wait before requesting another code": "انتظر قليلًا قبل طلب رمز جديد",
  "Could not send the email. Please try again":
    "تعذر إرسال البريد الإلكتروني. حاول مرة أخرى",
  "Please sign in": "سجّل الدخول أولًا",
  "Please sign in again": "سجّل الدخول مرة أخرى",
  "This link has expired. Please ask for a new one":
    "انتهت صلاحية هذا الرابط. اطلب رابطًا جديدًا",
  "You don't have access to this": "ليست لديك صلاحية لهذا الإجراء",
  "You don't have access to approve refunds":
    "ليست لديك صلاحية الموافقة على الاسترداد",
  "Amenity not found": "الميزة غير موجودة",
  "There is no draft to publish": "لا توجد مسودة لنشرها",
  "This area doesn't exist": "هذه المنطقة لم تعد موجودة",
  "One of the amenities doesn't exist": "إحدى المميزات لم تعد موجودة",
  "Upload the photo before adding it": "ارفع الصورة قبل إضافتها",
  "Apartment not found": "الشقة غير موجودة",
  "Area not found": "المنطقة غير موجودة",
  "Booking not found": "الحجز غير موجود",
  "Car not found": "السيارة غير موجودة",
  "Car type not found": "نوع السيارة غير موجود",
  "Driver not found": "السائق غير موجود",
  "Guest not found": "الضيف غير موجود",
  "Member not found": "العضو غير موجود",
  "Role not found": "الدور غير موجود",
  "Assign a driver first": "عيّن سائقًا أولًا",
  "Check-in is in the past": "تاريخ الوصول في الماضي",
  "Check-in is too far ahead": "تاريخ الوصول أبعد من الحد المسموح",
  "Check-out must be after check-in": "المغادرة يجب أن تكون بعد الوصول",
  "Choose a later check-out date": "اختر تاريخ مغادرة أبعد",
  "Choose a period of 1 to 400 days": "اختر فترة من يوم إلى 400 يوم",
  "Choose a time in the future": "اختر وقتًا في المستقبل",
  "Choose a time within the pick-up hours": "اختر وقتًا داخل ساعات الاستلام",
  "Choose an apartment to open": "اختر الشقة التي سيفتحها الإشعار",
  "Choose the first and last day": "اختر أول يوم وآخر يوم",
  "Choose two years at most": "أقصى فترة سنتان",
  "Drop-off must be after pick-up": "التسليم يجب أن يكون بعد الاستلام",
  "Give its members another role first":
    "انقل أعضاء هذا الدور إلى دور آخر أولًا",
  "Guests can't sign in without this email":
    "لا يمكن للضيوف تسجيل الدخول بدون هذه الرسالة",
  "Move this area's apartments first, or hide it":
    "انقل شقق هذه المنطقة أولًا، أو أخفِها",
  "Move this type's cars first, or hide it":
    "انقل سيارات هذا النوع أولًا، أو أخفِه",
  "Only confirmed bookings can be changed": "يمكن تعديل الحجوزات المؤكدة فقط",
  "Pick-up is in the past": "موعد الاستلام في الماضي",
  "Pick-up is too far ahead": "موعد الاستلام أبعد من الحد المسموح",
  "The address is required": "العنوان مطلوب",
  "The apartment isn't free on these dates": "الشقة غير متاحة في هذه التواريخ",
  "The booking has just changed. Please try again":
    "تغيّر الحجز الآن. حاول مرة أخرى",
  "The car isn't free at this time": "السيارة غير متاحة في هذا الوقت",
  "The car isn't free on these dates": "السيارة غير متاحة في هذه التواريخ",
  "The charge is more than the guest paid": "الخصم أكبر من المبلغ المدفوع",
  "The driver's licence expires before drop-off":
    "رخصة السائق تنتهي قبل موعد التسليم",
  "The driver isn't free at this time": "السائق غير متاح في هذا الوقت",
  "The guest drives this car": "هذا الحجز بدون سائق",
  "The message must include {Code}": "يجب أن تحتوي الرسالة على {الرمز}",
  "The minimum stay is longer than the maximum":
    "أقل مدة إقامة أطول من أقصى مدة",
  "The shortest refund time is longer than the longest":
    "أقل مدة لرد المبلغ أطول من أقصى مدة",
  "The rental is shorter than the minimum": "مدة الإيجار أقل من الحد الأدنى",
  "The stay is longer than the maximum": "الإقامة أطول من الحد الأقصى",
  "The stay is shorter than the minimum": "الإقامة أقصر من الحد الأدنى",
  "There is already a role with this name": "يوجد دور بهذا الاسم",
  "There is nothing to publish": "لا توجد تعديلات لنشرها",
  "These are the current dates": "هذه هي التواريخ الحالية",
  "This apartment isn't taking bookings right now":
    "الحجز متوقف لهذه الشقة حاليًا",
  "This apartment has upcoming bookings. Hide it or pause bookings instead":
    "لهذه الشقة حجوزات قادمة. أخفِها أو أوقف الحجز بدلًا من الحذف",
  "This booking already has an open request": "لهذا الحجز طلب مفتوح بالفعل",
  "This booking can't be cancelled": "لا يمكن إلغاء هذا الحجز",
  "This booking is already paid": "هذا الحجز مدفوع بالفعل",
  "This booking isn't confirmed": "هذا الحجز غير مؤكد",
  "This booking was cancelled": "تم إلغاء هذا الحجز",
  "This car has upcoming bookings. Hide it instead":
    "لهذه السيارة حجوزات قادمة. أخفِها بدلًا من الحذف",
  "This car isn't offered with this service":
    "هذه السيارة غير متاحة بهذه الخدمة",
  "This document has changed. Please open it again":
    "تغيّر هذا المستند. افتحه مرة أخرى",
  "This driver has trips. Make them inactive instead":
    "لهذا السائق رحلات. أوقفه بدلًا من الحذف",
  "This driver isn't active": "هذا السائق متوقف",
  "This email already belongs to a member":
    "هذا البريد الإلكتروني مسجل لعضو آخر",
  "This member has already joined": "هذا العضو انضم بالفعل",
  "This member hasn't accepted the invitation yet":
    "هذا العضو لم يقبل الدعوة بعد",
  "This notification was already sent": "تم إرسال هذا الإشعار بالفعل",
  "This refund was already sent": "تم تحويل هذا المبلغ بالفعل",
  "This rental has ended": "انتهى هذا الإيجار",
  "This request isn't waiting for payment": "هذا الطلب لا ينتظر الدفع",
  "This request was already decided": "تم البت في هذا الطلب بالفعل",
  "This stay has ended": "انتهت هذه الإقامة",
  "Too many guests for this apartment": "عدد الضيوف أكبر من سعة الشقة",
  "Type the guest's name to confirm": "اكتب اسم الضيف للتأكيد",
  "Upcoming bookings must be cancelled first":
    "يجب إلغاء الحجوزات القادمة أولًا",
  "Set a price with a driver, for self-drive, or both":
    "حدد السعر مع سائق أو بدون سائق أو كليهما",
  "You can't change your own role or status": "لا يمكنك تغيير دورك أو حالتك",
  "You can't remove your own access to the team":
    "لا يمكنك إزالة صلاحيتك على الفريق",
  "Choose at least one permission": "اختر صلاحية واحدة على الأقل",
  "Choose at least one guest": "اختر ضيفًا واحدًا على الأقل",
  "Write it in at least one language": "اكتب النص بلغة واحدة على الأقل",
  "Each language needs a title and a message": "كل لغة تحتاج إلى عنوان ونص",
  "Tell the guest why": "اكتب السبب للضيف",
  "Enter a valid phone number": "اكتب رقم هاتف صحيحًا",
  "Use a date like 2026-12-24": "اختر التاريخ",
  "Use a time like 14:00": "اختر الوقت",
  "Use 4 to 8 digits": "استخدم من 4 إلى 8 أرقام",
  "Use a colour like #0A0A0A": "اكتب اللون بصيغة ‎#0A0A0A",
  "Use a version like 1.0.0": "اكتب الإصدار بصيغة 1.0.0",
  "Keep at least one language": "اترك لغة واحدة على الأقل",
  "The end must be after the start": "تاريخ الانتهاء يجب أن يكون بعد البداية",
  "The highest price must be above the lowest":
    "أعلى سعر يجب أن يكون أكبر من أقل سعر",
  "Invalid email address": "اكتب بريدًا إلكترونيًا صحيحًا",
};

export const translateServer = (message: string) => {
  if (currentLanguage() !== "ar") return message;
  if (ARABIC[message]) return ARABIC[message];
  if (message.startsWith("Too small") || message.startsWith("Invalid input")) {
    return "أكمل الحقول المطلوبة";
  }
  if (message.startsWith("Too big")) return "القيمة أكبر من المسموح";
  return message;
};
