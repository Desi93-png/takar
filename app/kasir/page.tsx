import { redirect } from "next/navigation";
import { Header } from "@/components/ui/Header";
import { KasirClient, type ProdukKasir } from "@/app/kasir/KasirClient";
import { namaPemilikDariSupabase } from "@/lib/pengguna";
import { createClient } from "@/lib/supabase/server";

export default async function HalamanKasir() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const [menuResult, transaksiResult] = await Promise.all([
    supabase
      .from("products")
      .select("id, nama, kategori, harga, hpp, stok, ilustrasi")
      .eq("user_id", user.id)
      .order("dibuat_pada", { ascending: true }),
    supabase
      .from("transactions")
      .select("nomor")
      .eq("user_id", user.id)
      .order("nomor", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (menuResult.error || transaksiResult.error) {
    throw new Error("Gagal memuat data kasir.");
  }

  return (
    <div className="min-h-screen">
      <Header
        aktif="kasir"
        namaPemilik={namaPemilikDariSupabase(user)}
        keterangan={user.email ?? "Pemilik"}
      />
      <KasirClient
        menu={(menuResult.data ?? []) as ProdukKasir[]}
        nomorTransaksiAwal={(transaksiResult.data?.nomor ?? 0) + 1}
      />
    </div>
  );
}
