import { useEffect, type ReactNode } from "react";
import logo from "../../assets/logo.png";
import photo from "../../assets/sign-in.jpg";
import { LanguageButton } from "../../layout/AppLayout";

export const AuthFrame = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
}) => {
  useEffect(() => {
    document.title = `${title} · Royal Rent`;
  }, [title]);
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col p-6">
        <LanguageButton className="self-end" />
        <div className="m-auto flex w-full max-w-[400px] flex-col gap-6 py-8">
          <img src={logo} alt="Royal Rent" width={130} height={70} />
          <div>
            <h1 className="font-title text-heading font-semibold">{title}</h1>
            <p className="text-muted">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
      <img
        src={photo}
        alt=""
        className="size-full object-cover max-lg:hidden lg:h-dvh"
      />
    </div>
  );
};
