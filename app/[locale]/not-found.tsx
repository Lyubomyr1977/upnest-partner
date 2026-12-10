import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section thanks">
      <div className="wrap narrow">
        <h1>404</h1>
        <p className="lead">Nie znaleziono strony · Сторінку не знайдено · Page not found</p>
        <Link href="/pl" className="btn btn-primary">UPNEST PARTNER</Link>
      </div>
    </section>
  );
}
