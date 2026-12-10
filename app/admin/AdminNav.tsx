import Link from "next/link";
import type { AdminUser } from "@/lib/admin/session";
import { logout } from "./actions";

const items = [
  { href: "/admin", label: "Огляд" },
  { href: "/admin/leads", label: "Заявки" },
  { href: "/admin/conversations", label: "AI-розмови" },
  { href: "/admin/vehicles", label: "Авто", admin: true },
  { href: "/admin/knowledge", label: "База знань AI", admin: true },
  { href: "/admin/sync", label: "Синхронізація" },
  { href: "/admin/audit", label: "Журнал дій", admin: true },
];

export function AdminShell({ user, title, children, actions }: { user: AdminUser; title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <Link href="/admin" className="adm-logo">UPNEST <span>admin</span></Link>
        <nav>
          {items.filter((i) => !i.admin || user.role === "admin").map((i) => (
            <Link key={i.href} href={i.href}>{i.label}</Link>
          ))}
        </nav>
        <div className="adm-user">
          <span>{user.name}</span>
          <small>{user.role === "admin" ? "Адміністратор" : "Менеджер"}</small>
          <form action={logout}><button className="adm-link">Вийти</button></form>
        </div>
      </aside>
      <main className="adm-main">
        <header className="adm-top"><h1>{title}</h1>{actions}</header>
        {children}
      </main>
    </div>
  );
}

export const STATUS_LABEL: Record<string, string> = {
  NEW: "Нова", CONTACTED: "Зв’язались", QUALIFIED: "Кваліфікована", MEETING: "Зустріч",
  DOCUMENTS: "Документи", CONNECTED: "Підключено", LOST: "Втрачено",
};
export const TYPE_LABEL: Record<string, string> = { recruit: "Водій", rental: "Оренда", partner: "B2B" };
export const fmtDate = (d: Date | string | null) =>
  d ? new Intl.DateTimeFormat("uk-UA", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Warsaw" }).format(new Date(d)) : "—";
