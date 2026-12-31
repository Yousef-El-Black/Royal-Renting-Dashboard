import { lazy, useEffect, type ReactNode } from "react";
import { Route, Routes, useLocation } from "react-router";
import { Failed, Empty, Loading } from "./components/ui";
import { AppLayout } from "./layout/AppLayout";
import { findNavItem } from "./layout/navigation";
import { Page } from "./layout/Page";
import { useAuth } from "./lib/auth";
import { useI18n } from "./lib/i18n";
import { ForgotPassword, SetPassword } from "./pages/auth/Password";
import { SignIn } from "./pages/auth/SignIn";

const Overview = lazy(() => import("./pages/Overview"));
const More = lazy(() => import("./pages/More"));
const Bookings = lazy(() => import("./pages/bookings/Bookings"));
const BookingDetails = lazy(() => import("./pages/bookings/BookingDetails"));
const Changes = lazy(() => import("./pages/bookings/Changes"));
const Calendar = lazy(() => import("./pages/Calendar"));
const CarBookings = lazy(() => import("./pages/cars/CarBookings"));
const CarBookingDetails = lazy(() => import("./pages/cars/CarBookingDetails"));
const Apartments = lazy(() => import("./pages/apartments/Apartments"));
const EditApartment = lazy(() => import("./pages/apartments/EditApartment"));
const Cars = lazy(() => import("./pages/cars/Cars"));
const Guests = lazy(() => import("./pages/guests/Guests"));
const GuestProfile = lazy(() => import("./pages/guests/GuestProfile"));
const IdReview = lazy(() => import("./pages/guests/IdReview"));
const Reviews = lazy(() => import("./pages/guests/Reviews"));
const Payments = lazy(() => import("./pages/finance/Payments"));
const Reports = lazy(() => import("./pages/finance/Reports"));
const AppScreens = lazy(() => import("./pages/control/AppScreens"));
const AppTexts = lazy(() => import("./pages/control/AppTexts"));
const Rules = lazy(() => import("./pages/control/Rules"));
const Areas = lazy(() => import("./pages/control/Areas"));
const Notifications = lazy(() => import("./pages/control/Notifications"));
const Messages = lazy(() => import("./pages/control/Messages"));
const Faq = lazy(() => import("./pages/control/Faq"));
const Identity = lazy(() => import("./pages/control/Identity"));
const Settings = lazy(() => import("./pages/control/Settings"));
const Team = lazy(() => import("./pages/team/Team"));

const Message = ({ title, text }: { title: string; text: string }) => (
  <Page title={title} back="/">
    <Empty>{text}</Empty>
  </Page>
);

// The server refuses too. This only spares people a page full of errors.
const Allowed = ({ to, children }: { to: string; children: ReactNode }) => {
  const { t } = useI18n();
  const { can } = useAuth();
  return can(...findNavItem(to).needs) ? (
    children
  ) : (
    <Message
      title={t("No access", "لا توجد صلاحية")}
      text={t(
        "Your role doesn't include this page. Ask a system admin if you need it.",
        "دورك لا يشمل هذه الصفحة. اطلب الصلاحية من مدير النظام إذا كنت تحتاجها.",
      )}
    />
  );
};

const NotFound = () => {
  const { t } = useI18n();
  return (
    <Message
      title={t("Page not found", "الصفحة غير موجودة")}
      text={t(
        "This link doesn't lead anywhere.",
        "هذا الرابط لا يؤدي إلى أي صفحة.",
      )}
    />
  );
};

const PAGES: [path: string, page: ReactNode, details?: ReactNode][] = [
  ["/bookings", <Bookings />, <BookingDetails />],
  ["/changes", <Changes />],
  ["/calendar", <Calendar />],
  ["/car-bookings", <CarBookings />, <CarBookingDetails />],
  ["/apartments", <Apartments />, <EditApartment />],
  ["/cars", <Cars />],
  ["/guests", <Guests />, <GuestProfile />],
  ["/id-review", <IdReview />],
  ["/reviews", <Reviews />],
  ["/payments", <Payments />],
  ["/reports", <Reports />],
  ["/app-screens", <AppScreens />],
  ["/app-texts", <AppTexts />],
  ["/rules", <Rules />],
  ["/areas", <Areas />],
  ["/notifications", <Notifications />],
  ["/messages", <Messages />],
  ["/faq", <Faq />],
  ["/identity", <Identity />],
  ["/settings", <Settings />],
  ["/team", <Team />],
];

export const App = () => {
  const { staff, loading, error, retry } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (loading) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <Loading />
      </div>
    );
  }
  return (
    <Routes>
      <Route path="/set-password" element={<SetPassword />} />
      {error && !staff ? (
        <Route path="*" element={<Failed error={error} retry={retry} />} />
      ) : !staff ? (
        <>
          <Route path="/forgot-password" element={<ForgotPassword />} />
          {/* The address stays, so signing in opens the page asked for. */}
          <Route path="*" element={<SignIn />} />
        </>
      ) : (
        <Route element={<AppLayout />}>
          <Route index element={<Overview />} />
          <Route path="/more" element={<More />} />
          {PAGES.map(([path, page, details]) => (
            <Route key={path} path={path}>
              <Route index element={<Allowed to={path}>{page}</Allowed>} />
              {details && (
                <Route
                  path=":id"
                  element={<Allowed to={path}>{details}</Allowed>}
                />
              )}
            </Route>
          ))}
          <Route
            path="/apartments/new"
            element={
              <Allowed to="/apartments">
                <EditApartment />
              </Allowed>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      )}
    </Routes>
  );
};
