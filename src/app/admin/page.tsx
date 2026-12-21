import { Suspense } from "react";
import AdminDashboard from "@/components/AdminDashboard";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  getAdminCompetitorsList,
  getAdminOrders,
  getManagerDiscounts,
  searchAdminWarehouseStock,
} from "@/lib/db/admin-queries";

async function AdminContent() {
  const role = await getCurrentAdminRole();
  const competitors = getAdminCompetitorsList();

  if (!role) {
    return (
      <AdminDashboard
        initialRole={null}
        initialOrders={[]}
        initialDiscounts={[]}
        initialWarehouse={[]}
        competitors={competitors}
      />
    );
  }

  const [orders, discounts, warehouse] = await Promise.all([
    Promise.resolve(getAdminOrders(100)),
    Promise.resolve(getManagerDiscounts()),
    Promise.resolve(searchAdminWarehouseStock("", 60)),
  ]);

  return (
    <AdminDashboard
      initialRole={role}
      initialOrders={orders}
      initialDiscounts={discounts}
      initialWarehouse={warehouse}
      competitors={competitors}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center font-mono text-xs">
          Загрузка закрытой Админки ELAR.GROUP...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
