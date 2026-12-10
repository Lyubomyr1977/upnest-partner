/**
 * Starter knowledge base for the AI assistant, built from the approved site texts.
 * After seeding, managers edit it in /admin/knowledge. The assistant answers ONLY from these entries.
 */
import { pl } from "./dict/pl";
import { uk } from "./dict/uk";
import { ru } from "./dict/ru";
import { en } from "./dict/en";

type Entry = { category: string; title: string; content: string; language: string };

const noPrices: Record<string, string> = {
  pl: "Ceny wynajmu, kaucje, prowizje i warunki rozliczeń nie są jeszcze zatwierdzone do publikacji. Podaje je menedżer na konsultacji. Asystent nie podaje kwot ani nie obiecuje zarobków.",
  uk: "Вартість оренди, застава, комісії та умови розрахунків ще не затверджені для публікації. Їх повідомляє менеджер на консультації. Асистент не називає сум і не обіцяє заробіток.",
  ru: "Стоимость аренды, залог, комиссии и условия расчётов ещё не утверждены для публикации. Их сообщает менеджер на консультации. Ассистент не называет сумм и не обещает заработок.",
  en: "Rental prices, deposits, commissions and payout terms are not yet approved for publication. A manager gives them during the consultation. The assistant does not quote amounts or promise earnings.",
};

function build(lang: string, t: typeof pl): Entry[] {
  const list = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  return [
    { category: "about", title: t.about.title, content: `${t.about.lead}\n${t.about.missionText}\n${t.about.partnerText}`, language: lang },
    { category: "platforms", title: t.taxi.platformsTitle, content: t.taxi.platformsLead, language: lang },
    { category: "requirements", title: t.taxi.requirementsTitle, content: list(t.taxi.requirements), language: lang },
    { category: "documents", title: t.taxi.documentsTitle, content: `${list(t.taxi.documents)}\n${t.taxi.documentsNote}`, language: lang },
    { category: "own_car", title: t.own.carReqTitle, content: `${list(t.own.carReq)}\n${t.own.docsTitle}:\n${list(t.own.docs)}\n${t.own.settleText}`, language: lang },
    { category: "process", title: t.home.stepsTitle, content: t.home.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join("\n"), language: lang },
    { category: "rental", title: t.cars.title, content: `${t.home.carsLead}\n${t.home.directions[1].text}`, language: lang },
    { category: "partners", title: t.partners.title, content: `${t.partners.lead}\n${t.partners.areas.map((a) => `- ${a.title}: ${a.text}`).join("\n")}\n${t.partners.modelText}`, language: lang },
    { category: "prices", title: "Prices / Ceny", content: noPrices[lang], language: lang },
    ...t.faq.items.map((f) => ({ category: "faq", title: f.q, content: f.a, language: lang })),
  ];
}

export const starterKnowledge: Entry[] = [...build("pl", pl), ...build("uk", uk), ...build("ru", ru), ...build("en", en)];
