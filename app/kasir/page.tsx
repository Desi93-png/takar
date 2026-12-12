import { Header } from "@/components/ui/Header";
import { KasirClient } from "@/app/kasir/KasirClient";
import { MENU } from "@/lib/data-contoh";

export default function HalamanKasir() {
  return (
    <div className="min-h-screen">
      <Header aktif="kasir" />
      <KasirClient menu={MENU} />
    </div>
  );
}
