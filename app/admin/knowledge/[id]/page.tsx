import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { saveKnowledge } from "../../actions";
import { AdminShell } from "../../AdminNav";

export const dynamic = "force-dynamic";

export default async function KnowledgeEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> }) {
  const user = await requireAdmin("admin");
  const { id } = await params;
  const { lang } = await searchParams;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const e = isNew ? undefined : await db().query.knowledgeBase.findFirst({ where: eq(schema.knowledgeBase.id, id) });
  if (!isNew && !e) notFound();
  const language = e?.language ?? (["pl", "uk", "ru", "en"].includes(lang ?? "") ? lang : "pl");
  return (
    <AdminShell user={user} title={isNew ? "Новий запис" : e!.title} actions={<Link className="adm-link" href={`/admin/knowledge?lang=${language}`}>← До списку</Link>}>
      <form action={saveKnowledge} className="adm-form">
        <input type="hidden" name="id" value={e?.id ?? ""} />
        <label>Мова
          <select name="language" defaultValue={language}>{["pl", "uk", "ru", "en"].map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <label>Категорія (напр. requirements, documents, rental, prices, faq)<input name="category" defaultValue={e?.category} required maxLength={40} /></label>
        <label>Назва<input name="title" defaultValue={e?.title} required maxLength={200} /></label>
        <label>Текст<textarea name="content" rows={12} defaultValue={e?.content} required maxLength={8000} /></label>
        <button className="adm-btn">Зберегти</button>
      </form>
    </AdminShell>
  );
}
