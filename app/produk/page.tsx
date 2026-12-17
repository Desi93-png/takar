import { redirect } from "next/navigation";
import { Header } from "@/components/ui/Header";
import { ProdukClient, type Produk } from "@/app/produk/ProdukClient";
import { createClient } from "@/lib/supabase/server";

export default async function HalamanProduk() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const { data } = await supabase
    .from("products")
    .select("id, nama, kategori, harga, hpp, stok, ilustrasi")
    .order("dibuat_pada", { ascending: true });

  return (
    <div className="min-h-screen">
      <Header aktif="produk" keterangan={user.email ?? "Pemilik"} />
      <ProdukClient produkAwal={(data ?? []) as Produk[]} />
    </div>
  );
}
