import { redirect } from "next/navigation";
import { Header } from "@/components/ui/Header";
import { namaPemilikDariSupabase } from "@/lib/pengguna";
import { createClient } from "@/lib/supabase/server";
import { HppClient } from "../[id]/hpp/HppClient";

export default async function HalamanTambahProduk() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const { data: produk, error } = await supabase
    .from("products")
    .select("kategori")
    .eq("user_id", user.id);

  if (error) {
    throw new Error("Gagal memuat kategori menu.");
  }

  return (
    <div className="min-h-screen">
      <Header
        aktif="produk"
        namaPemilik={namaPemilikDariSupabase(user)}
        keterangan={user.email ?? "Pemilik"}
      />
      <HppClient
        mode="tambah"
        saranKategori={[
          ...new Set((produk ?? []).map((item) => item.kategori)),
        ]}
      />
    </div>
  );
}
