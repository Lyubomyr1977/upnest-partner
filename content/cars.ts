/**
 * STAND-IN catalog. Replace with real NZT Cars data:
 * set CARS_CSV_URL (Google Sheets published as CSV) and this list is no longer used.
 * Prices are null on purpose: they show "on request" until confirmed.
 */
export type CarStatus = "available" | "reserved" | "rented";
export type Car = {
  id: string;
  brand: string;
  model: string;
  year: number;
  body: "sedan" | "estate" | "hatchback" | "suv" | "van";
  engine: "hybrid" | "petrol" | "lpg" | "electric" | "diesel";
  gearbox: "automatic" | "manual";
  price: number | null; // PLN per period
  period: string; // e.g. "tydzień"
  deposit: number | null; // PLN
  extra: string;
  terms: string;
  status: CarStatus;
  city: string;
  photos: string[]; // paths in /public/images/cars or absolute URLs
};

export const sampleCars: Car[] = [
  { id: "toyota-corolla-hybrid", brand: "Toyota", model: "Corolla Hybrid", year: 2022, body: "sedan", engine: "hybrid", gearbox: "automatic", price: null, period: "", deposit: null, extra: "", terms: "", status: "available", city: "Warszawa", photos: [] },
  { id: "toyota-camry-hybrid", brand: "Toyota", model: "Camry Hybrid", year: 2021, body: "sedan", engine: "hybrid", gearbox: "automatic", price: null, period: "", deposit: null, extra: "", terms: "", status: "available", city: "Warszawa", photos: [] },
  { id: "kia-niro-hev", brand: "Kia", model: "Niro HEV", year: 2022, body: "suv", engine: "hybrid", gearbox: "automatic", price: null, period: "", deposit: null, extra: "", terms: "", status: "reserved", city: "Warszawa", photos: [] },
  { id: "toyota-corolla-ts", brand: "Toyota", model: "Corolla Touring Sports", year: 2023, body: "estate", engine: "hybrid", gearbox: "automatic", price: null, period: "", deposit: null, extra: "", terms: "", status: "available", city: "Warszawa", photos: [] },
  { id: "skoda-octavia", brand: "Škoda", model: "Octavia", year: 2021, body: "estate", engine: "lpg", gearbox: "manual", price: null, period: "", deposit: null, extra: "", terms: "", status: "rented", city: "Warszawa", photos: [] },
  { id: "hyundai-ioniq", brand: "Hyundai", model: "Ioniq Hybrid", year: 2021, body: "hatchback", engine: "hybrid", gearbox: "automatic", price: null, period: "", deposit: null, extra: "", terms: "", status: "available", city: "Warszawa", photos: [] },
];
