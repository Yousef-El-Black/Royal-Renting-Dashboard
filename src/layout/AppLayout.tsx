import { Suspense, useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import logo from "../assets/logo.png";
import { IconButton } from "../components/Button";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { Icon } from "../components/Icon";
import { Avatar, Loading } from "../components/ui";
import { useAuth } from "../lib/auth";
import { useI18n } from "../lib/i18n";
import { ROLES } from "../lib/labels";
import { NAVIGATION, findNavItem } from "./navigation";

export const useNavigation = () => {
  const { can } = useAuth();
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter(({ needs }) => can(...needs)),
  })).filter(({ items }) => items.length);
};

export const LanguageButton = ({ className = "" }: { className?: string }) => {
  const { lang, setLang } = useI18n();
  return (
    <button
      type="button"
      lang={lang === "ar" ? "en" : "ar"}
      onClick={() => setLang(lang === "ar" ? "en" : "ar")}
      className={`flex h-[42px] items-center gap-2 rounded-md font-medium hover:text-muted ${className}`}
    >
      <Icon name="globe" />
      {lang === "ar" ? "English" : "العربية"}
    </button>
  );
};

export const AccountRow = () => {
  const { staff, signOut } = useAuth();
  const { t, label } = useI18n();
  if (!staff) return null;
  return (
    <div className="flex items-center gap-3">
      <Avatar name={staff.name} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{staff.name}</div>
        <div className="truncate text-caption text-muted">
          {staff.roleName ?? label(ROLES[staff.role])}
        </div>
      </div>
      <IconButton
        icon="logout"
        label={t("Sign out", "تسجيل الخروج")}
        onClick={() => void signOut()}
      />
    </div>
  );
};

const Sidebar = () => {
  const { label } = useI18n();
  const groups = useNavigation();
  const nav = useRef<HTMLElement>(null);
  // The list is taller than most screens, so start where the open page is.
  useEffect(() => {
    nav.current
      ?.querySelector("[aria-current=page]")
      ?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <aside className="sticky top-0 flex h-dvh w-[264px] shrink-0 flex-col border-e border-line max-lg:hidden">
      <div className="px-7 pt-6 pb-2">
        <img src={logo} alt="Royal Rent" width={97} height={52} />
      </div>
      <nav
        ref={nav}
        className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-4 pb-4"
      >
        {groups.map((group) => (
          <div key={group.label.en} className="flex flex-col gap-0.5">
            <div className="px-3.5 pt-2 pb-1 text-caption text-muted">
              {label(group.label)}
            </div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `flex min-h-[34px] items-center gap-3 rounded-md px-3.5 font-medium transition-colors ${
                    isActive ? "bg-ink text-white" : "hover:bg-surface"
                  }`
                }
              >
                <Icon name={item.icon} />
                {label(item.label)}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-4 pt-1 pb-4">
        <LanguageButton className="px-3.5" />
        <AccountRow />
      </div>
    </aside>
  );
};

const TabBar = () => {
  const { t } = useI18n();
  const { can } = useAuth();
  const tabs = [
    { ...findNavItem("/"), text: t("Home", "الرئيسية") },
    { ...findNavItem("/bookings"), text: t("Bookings", "الحجوزات") },
    { ...findNavItem("/calendar"), text: t("Calendar", "التقويم") },
    { ...findNavItem("/guests"), text: t("Guests", "الضيوف") },
    {
      to: "/more",
      icon: "menu" as const,
      needs: [],
      text: t("More", "المزيد"),
    },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white px-2 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      {tabs
        .filter(({ needs }) => can(...needs))
        .map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === "/"}
            className={({ isActive }) =>
              `flex min-w-0 flex-1 flex-col items-center gap-1 py-1 text-caption ${
                isActive ? "font-semibold text-ink" : "text-icon"
              }`
            }
          >
            <Icon name={tab.icon} size={22} />
            {tab.text}
          </NavLink>
        ))}
    </nav>
  );
};

export const AppLayout = () => (
  <div className="flex min-h-dvh">
    <Sidebar />
    <main className="min-w-0 flex-1 max-lg:pb-24">
      <ErrorBoundary key={useLocation().pathname}>
        <Suspense
          fallback={
            <div className="p-4 lg:p-8">
              <Loading />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </ErrorBoundary>
    </main>
    <TabBar />
  </div>
);
