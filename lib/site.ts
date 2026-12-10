/**
 * Contact details and site-wide settings.
 * Values come from environment variables so they can be changed without code edits
 * (later: from the admin panel). Empty values are hidden on the site.
 */
export const site = {
  name: "UPNEST PARTNER",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://upnest.example").replace(/\/$/, ""),
  phone: process.env.NEXT_PUBLIC_PHONE || "",
  email: process.env.NEXT_PUBLIC_EMAIL || "kontakt@upnest.example",
  telegram: process.env.NEXT_PUBLIC_TELEGRAM || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "",
  office: process.env.NEXT_PUBLIC_OFFICE || "Warszawa",
  hours: process.env.NEXT_PUBLIC_HOURS || "",
  cities: ["Warszawa"],
  platforms: ["Uber", "Bolt", "FREENOW"],
  carPartner: "NZT Cars",
  /** Put real photographs in /public/images and set the paths here. */
  images: {
    hero: "", // e.g. "/images/hero.jpg" (driver or car in the city)
    about: "", // office / team photo
  },
};

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}
