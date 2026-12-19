import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/ui/Header";
import { DAFTAR_ILUSTRASI, type JenisMenu } from "@/components/ilustrasi/MenuArt";
import { namaPemilikDariSupabase } from "@/lib/pengguna";
import { createClient } from "@/lib/supabase/server";
import { DAFTAR_SATUAN, type Bahan, type Resep, type Satuan } from "@/lib/hitung";
import { HppClient } from "./HppClient";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSatuan(value: unknown): value is Satuan {
  return typeof value === "string" && DAFTAR_SATUAN.some((satuan) => satuan === value);
}

function isBahan(value: unknown): value is Bahan {
  return (
    isRecord(value) &&
    typeof value.nama === "string" &&
    typeof value.harga_beli === "number" &&
    Number.isFinite(value.harga_beli) &&
    typeof value.jumlah_beli === "number" &&
    Number.isFinite(value.jumlah_beli) &&
    isSatuan(value.satuan_beli) &&
    typeof value.dipakai === "number" &&
    Number.isFinite(value.dipakai) &&
    isSatuan(value.satuan_pakai)
  );
}

function isResep(value: unknown): value is Resep {
  return (
    isRecord(value) &&
    typeof value.porsi === "number" &&
    Number.isFinite(value.porsi) &&
    typeof value.margin === "number" &&
    Number.isFinite(value.margin) &&
    Array.isArray(value.bahan) &&
    value.bahan.every(isBahan) &&
    typeof value.tenaga_kerja === "number" &&
    Number.isFinite(value.tenaga_kerja) &&
    typeof value.biaya_lain === "number" &&
    Number.isFinite(value.biaya_lain)
  );
}

function isJenisMenu(value: string): value is JenisMenu {
  return DAFTAR_ILUSTRASI.some(({ jenis }) => jenis === value);
}

export default async function HalamanHitungHpp({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const { data, error } = await supabase
    .from("products")
    .select("id, nama, kategori, harga, hpp, stok, ilustrasi, resep")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Gagal memuat menu untuk menghitung HPP.");
  }
  if (!data) {
    notFound();
  }
  if (!isJenisMenu(data.ilustrasi)) {
    throw new Error("Ilustrasi menu tidak valid.");
  }
  if (data.resep !== null && !isResep(data.resep)) {
    throw new Error("Format resep menu tidak valid.");
  }

  const { data: produkLain, error: kategoriError } = await supabase
    .from("products")
    .select("kategori")
    .eq("user_id", user.id);

  if (kategoriError) {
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
        mode="ubah"
        saranKategori={[
          ...new Set((produkLain ?? []).map((produk) => produk.kategori)),
        ]}
        produk={{
          id: data.id,
          nama: data.nama,
          kategori: data.kategori,
          harga: data.harga,
          hpp: data.hpp,
          stok: data.stok,
          ilustrasi: data.ilustrasi,
          resep: data.resep,
        }}
      />
    </div>
  );
}
