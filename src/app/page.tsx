import { Suspense } from "react";
import CaliperTerminal from "@/components/CaliperTerminal";
import {
  getCatalogStats,
  getPublicCategories,
  searchPublicProductsAdvanced,
} from "@/lib/db/public-queries";

async function CatalogContent() {
  const [stats, categories, initialProducts] = await Promise.all([
    Promise.resolve(getCatalogStats()),
    Promise.resolve(getPublicCategories()),
    Promise.resolve(searchPublicProductsAdvanced({ limit: 30 })),
  ]);

  return (
    <CaliperTerminal
      initialProducts={initialProducts}
      categories={categories}
      initialStats={stats}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center font-mono text-sm">
          Загрузка терминала ELAR.GROUP...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
