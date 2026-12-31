import { Link } from "react-router";
import { Icon } from "../components/Icon";
import { AccountRow, LanguageButton, useNavigation } from "../layout/AppLayout";
import { Page } from "../layout/Page";
import { useI18n } from "../lib/i18n";

// The pages that have no tab of their own on phones.
const More = () => {
  const { t, label } = useI18n();
  return (
    <Page title={t("More", "المزيد")}>
      <div className="rounded-lg border border-line p-4">
        <AccountRow />
      </div>
      {useNavigation().map((group) => (
        <section key={group.label.en} className="flex flex-col gap-2">
          <h2 className="text-caption text-muted">{label(group.label)}</h2>
          <div className="divide-y divide-line rounded-lg border border-line">
            {group.items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 px-4 py-3.5 font-medium"
              >
                <Icon name={item.icon} />
                <span className="flex-1">{label(item.label)}</span>
                <Icon name="chevron-right" size={18} className="text-icon" />
              </Link>
            ))}
          </div>
        </section>
      ))}
      <LanguageButton />
    </Page>
  );
};

export default More;
