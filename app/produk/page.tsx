import { redirect } from "next/navigation";
import { Header } from "@/components/ui/Header";
import { ProdukClient, type Produk } from "@/app/produk/ProdukClient";
import { namaPemilikDariSupabase } from "@/lib/pengguna";
import { createClient } from "@/lib/supabase/server";

export default async function HalamanProduk() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const { data, error } = await supabase
    .from("products")
    .select("id, nama, kategori, harga, hpp, stok, ilustrasi")
    .eq("user_id", user.id)
    .order("dibuat_pada", { ascending: true });

  if (error) {
    throw new Error("Gagal memuat menu produk.");
  }

  return (
    <div className="min-h-screen">
      <Header
        aktif="produk"
        namaPemilik={namaPemilikDariSupabase(user)}
        keterangan={user.email ?? "Pemilik"}
      />
      <ProdukClient produkAwal={(data ?? []) as Produk[]} />
    </div>
  );
}
