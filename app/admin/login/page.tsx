import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/admin/session";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <div className="adm-login">
      <div className="adm-card">
        <p className="adm-logo">UPNEST <span>admin</span></p>
        <LoginForm />
      </div>
    </div>
  );
}
