import { Suspense } from "react";
import CaliperTerminal from "@/components/CaliperTerminal";
import {
  getAvailableDiameters,
  getCatalogStats,
  getFilterSuggestions,
  getPublicCategories,
  searchPublicProductsAdvanced,
} from "@/lib/db/public-queries";

async function CatalogContent() {
  const [stats, categories, initialProducts, initialDiameters, initialSuggestions] =
    await Promise.all([
      Promise.resolve(getCatalogStats()),
      Promise.resolve(getPublicCategories()),
      Promise.resolve(searchPublicProductsAdvanced({ limit: 40, sortBy: "size_asc" })),
      Promise.resolve(getAvailableDiameters({})),
      Promise.resolve(getFilterSuggestions({})),
    ]);

  return (
    <CaliperTerminal
      initialProducts={initialProducts}
      categories={categories}
      initialStats={stats}
      initialDiameters={initialDiameters}
      initialSuggestions={initialSuggestions}
    />
  );
}

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">
        Оптовые поставки крепежа и метизов DIN, ГОСТ, ISO — ELAR.GROUP (с НДС 22%,
        заказ от 30 000 ₽)
      </h1>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center font-mono text-sm">
            Загрузка терминала ELAR.GROUP...
          </div>
        }
      >
        <CatalogContent />
      </Suspense>
    </>
  );
}
