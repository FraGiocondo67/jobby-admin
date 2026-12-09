"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/AuthProvider";
import { useT } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const NAV_ITEMS = [
  { href: "/users", key: "users", disabled: false },
  { href: "/categories", key: "categories", disabled: false },
  { href: "/missions", key: "missions", disabled: false },
  { href: "/casellari", key: "casellari", disabled: false },
  { href: "/driver-auth", key: "driverAuth", disabled: false },
  { href: "/fees", key: "fees", disabled: false },
  { href: "/disputes", key: "disputes", disabled: false },
  { href: "/reviews", key: "reviews", disabled: true },
];

/** Voci disabilitate = schermate non ancora costruite (verranno aggiunte
 * una alla volta, come deciso: "lo scriverai tu su mie indicazioni"). */
export default function Sidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const t = useT();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="dot" />
        JOBBY Admin
      </div>
      <LanguageSwitcher dark />
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const active = pathname?.startsWith(item.href);
          if (item.disabled) {
            return (
              <span key={item.href} className="sidebar-link disabled" title={t("common.shell.comingSoon")}>
                {t(`common.nav.${item.key}`)}
              </span>
            );
          }
          return (
            <Link key={item.href} href={item.href} className={`sidebar-link${active ? " active" : ""}`}>
              {t(`common.nav.${item.key}`)}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user">
            <strong>{user.full_name || user.email}</strong>
            <div>{user.email}</div>
          </div>
        )}
        <button className="signout-btn" onClick={signOut}>
          {t("common.shell.signOut")}
        </button>
      </div>
    </aside>
  );
}
