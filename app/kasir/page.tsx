import { redirect } from "next/navigation";
import { Header } from "@/components/ui/Header";
import { KasirClient } from "@/app/kasir/KasirClient";
import { MENU } from "@/lib/data-contoh";
import { createClient } from "@/lib/supabase/server";

export default async function HalamanKasir() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  return (
    <div className="min-h-screen">
      <Header aktif="kasir" keterangan={user.email ?? "Pemilik"} />
      <KasirClient menu={MENU} />
    </div>
  );
}
