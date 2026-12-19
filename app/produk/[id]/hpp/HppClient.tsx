"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Plus, X } from "lucide-react";
import { KategoriArt } from "@/components/ilustrasi/KategoriArt";
import {
  DAFTAR_ILUSTRASI,
  MenuArt,
  type JenisMenu,
} from "@/components/ilustrasi/MenuArt";
import {
  DAFTAR_SATUAN,
  RESEP_KOSONG,
  biayaBahan,
  hargaJualDisarankan,
  hppPerPorsi,
  labaPerPorsi,
  satuanCocok,
  totalBahan,
  totalProduksi,
  type Bahan,
  type Resep,
  type Satuan,
} from "@/lib/hitung";
import { rupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

type ProdukHpp = {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  hpp: number | null;
  stok: number;
  ilustrasi: JenisMenu;
  resep: Resep | null;
};

type DetailMenu = {
  nama: string;
  kategori: string;
  harga: string;
  hpp: string;
  stok: string;
  ilustrasi: JenisMenu;
};

type DataDetailMenu = {
  nama: string;
  kategori: string;
  harga: number;
  hpp: number | null;
  stok: number;
  ilustrasi: JenisMenu;
};

const BAHAN_BARU: Bahan = {
  nama: "",
  harga_beli: 0,
  jumlah_beli: 0,
  satuan_beli: "gram",
  dipakai: 0,
  satuan_pakai: "gram",
};

function resepAwal(resep: Resep | null): Resep {
  if (resep) {
    return { ...resep, bahan: resep.bahan.map((bahan) => ({ ...bahan })) };
  }
  return { ...RESEP_KOSONG, bahan: [{ ...BAHAN_BARU }] };
}

function angkaDatabase(nilai: string): number | null {
  if (!/^\d+$/.test(nilai)) return null;
  const angka = Number(nilai);
  return Number.isSafeInteger(angka) && angka <= 2_147_483_647 ? angka : null;
}

function InputAngka({
  id,
  label,
  value,
  min = 0,
  max,
  step = "any",
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number | "any";
  onChange: (value: number) => void;
}) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-tinta-2">
      {label}
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value || ""}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className="min-h-12 w-full rounded-[14px] border border-garis bg-white px-3 text-base font-medium text-tinta outline-none transition-colors focus:border-hijau"
      />
    </label>
  );
}

export function HppClient({
  mode,
  produk,
  saranKategori,
}: {
  mode: "tambah" | "ubah";
  produk?: ProdukHpp;
  saranKategori: string[];
}) {
  const router = useRouter();
  const [detail, setDetail] = useState<DetailMenu>({
    nama: produk?.nama ?? "",
    kategori: produk?.kategori ?? "",
    harga: produk ? String(produk.harga) : "",
    hpp: produk?.hpp === null || produk?.hpp === undefined ? "" : String(produk.hpp),
    stok: produk ? String(produk.stok) : "",
    ilustrasi: produk?.ilustrasi ?? "kopi-susu",
  });
  const [resep, setResep] = useState(() => resepAwal(produk?.resep ?? null));
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [sedangSimpanMenu, setSedangSimpanMenu] = useState(false);
  const [sedangHapusMenu, setSedangHapusMenu] = useState(false);
  const [konfirmasiHapusMenu, setKonfirmasiHapusMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorMenu, setErrorMenu] = useState<string | null>(null);
  const [infoMenu, setInfoMenu] = useState<string | null>(null);

  const adaSatuanTidakCocok = resep.bahan.some(
    (bahan) => !satuanCocok(bahan.satuan_beli, bahan.satuan_pakai)
  );
  const totalBahanResep = totalBahan(resep.bahan);
  const totalBiaya = totalProduksi(resep);
  const hpp = hppPerPorsi(resep);
  const hargaSaran = hargaJualDisarankan(hpp, resep.margin);
  const laba = labaPerPorsi(Number(detail.harga) || 0, hpp);
  const hargaAngka = angkaDatabase(detail.harga);
  const hppAngka = detail.hpp.trim() === "" ? null : angkaDatabase(detail.hpp);
  const hargaDiBawahHpp =
    hppAngka !== null && hargaAngka !== null && hargaAngka < hppAngka;
  const isianValid =
    resep.porsi > 0 &&
    resep.margin >= 0 &&
    resep.margin <= 95 &&
    resep.tenaga_kerja >= 0 &&
    resep.biaya_lain >= 0 &&
    resep.bahan.every(
      (bahan) =>
        bahan.harga_beli >= 0 &&
        bahan.jumlah_beli >= 0 &&
        bahan.dipakai >= 0
    );

  function ubahResep<K extends keyof Resep>(kunci: K, nilai: Resep[K]) {
    setResep((sebelumnya) => ({ ...sebelumnya, [kunci]: nilai }));
  }

  function ubahBahan(index: number, perubahan: Partial<Bahan>) {
    setResep((sebelumnya) => ({
      ...sebelumnya,
      bahan: sebelumnya.bahan.map((bahan, i) =>
        i === index ? { ...bahan, ...perubahan } : bahan
      ),
    }));
  }

  function tambahBahan() {
    setResep((sebelumnya) => ({
      ...sebelumnya,
      bahan: [...sebelumnya.bahan, { ...BAHAN_BARU }],
    }));
  }

  function hapusBahan(index: number) {
    setResep((sebelumnya) => ({
      ...sebelumnya,
      bahan: sebelumnya.bahan.filter((_, i) => i !== index),
    }));
  }

  function ubahDetail<K extends keyof DetailMenu>(
    kunci: K,
    nilai: DetailMenu[K]
  ) {
    setDetail((sebelumnya) => ({ ...sebelumnya, [kunci]: nilai }));
    setErrorMenu(null);
    setInfoMenu(null);
  }

  function bacaDetailMenu(): DataDetailMenu | null {
    const harga = angkaDatabase(detail.harga);
    const hpp = detail.hpp.trim() === "" ? null : angkaDatabase(detail.hpp);
    const stok = angkaDatabase(detail.stok);

    if (
      !detail.nama.trim() ||
      !detail.kategori.trim() ||
      harga === null ||
      stok === null ||
      (detail.hpp.trim() !== "" && hpp === null)
    ) {
      setErrorMenu(
        "Nama dan kategori wajib diisi. Harga, HPP, dan stok harus angka bulat 0 atau lebih; HPP boleh dikosongkan."
      );
      return null;
    }

    return {
      nama: detail.nama.trim(),
      kategori: detail.kategori.trim(),
      harga,
      hpp,
      stok,
      ilustrasi: detail.ilustrasi,
    };
  }

  async function simpanDetailMenu() {
    if (mode !== "ubah" || !produk) return;
    setErrorMenu(null);
    setInfoMenu(null);
    const dataMenu = bacaDetailMenu();
    if (!dataMenu) return;

    setSedangSimpanMenu(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("products")
        .update(dataMenu)
        .eq("id", produk.id)
        .select("id")
        .single();

      if (updateError) {
        console.error("Gagal memperbarui detail menu.", updateError);
        setErrorMenu("Gagal memperbarui menu. Coba lagi.");
        return;
      }

      setInfoMenu("Detail menu berhasil disimpan.");
      router.refresh();
    } catch (reason) {
      console.error("Gagal memperbarui detail menu.", reason);
      setErrorMenu("Gagal memperbarui menu. Coba lagi.");
    } finally {
      setSedangSimpanMenu(false);
    }
  }

  async function hapusMenu() {
    if (mode !== "ubah" || !produk) return;
    setErrorMenu(null);
    setSedangHapusMenu(true);

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("products")
        .delete()
        .eq("id", produk.id)
        .select("id")
        .single();

      if (deleteError) {
        console.error("Gagal menghapus menu.", deleteError);
        setErrorMenu("Gagal menghapus menu. Coba lagi.");
        return;
      }

      router.push("/produk");
      router.refresh();
    } catch (reason) {
      console.error("Gagal menghapus menu.", reason);
      setErrorMenu("Gagal menghapus menu. Coba lagi.");
    } finally {
      setSedangHapusMenu(false);
    }
  }

  async function simpanMenuTanpaResep() {
    if (mode !== "tambah") return;
    setError(null);
    setErrorMenu(null);
    const dataMenu = bacaDetailMenu();
    if (!dataMenu) return;

    setSedangSimpanMenu(true);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("products").insert({
        ...dataMenu,
        resep: null,
      });

      if (insertError) {
        console.error("Gagal menyimpan menu tanpa HPP.", insertError);
        setErrorMenu("Gagal menyimpan menu. Coba lagi.");
        return;
      }

      router.push("/produk");
      router.refresh();
    } catch (reason) {
      console.error("Gagal menyimpan menu tanpa HPP.", reason);
      setErrorMenu("Gagal menyimpan menu. Coba lagi.");
    } finally {
      setSedangSimpanMenu(false);
    }
  }

  async function simpanHpp() {
    setError(null);
    setErrorMenu(null);
    const dataMenu = bacaDetailMenu();
    if (!dataMenu) return;
    if (adaSatuanTidakCocok) {
      setError("Satuan beli dan pakai harus sejenis sebelum HPP disimpan.");
      return;
    }
    if (!isianValid) {
      setError("Porsi harus lebih dari 0. Biaya harus 0 atau lebih, dan target margin antara 0–95%.");
      return;
    }

    setSedangSimpan(true);
    try {
      const supabase = createClient();
      if (mode === "tambah") {
        const { error: insertError } = await supabase.from("products").insert({
          ...dataMenu,
          resep,
          hpp: Math.round(hpp),
        });

        if (insertError) {
          console.error("Gagal menyimpan menu dan HPP.", insertError);
          setError("Gagal menyimpan menu dan HPP. Coba lagi.");
          return;
        }
      } else {
        if (!produk) return;
        const { error: updateError } = await supabase
          .from("products")
          .update({ ...dataMenu, resep, hpp: Math.round(hpp) })
          .eq("id", produk.id)
          .select("id")
          .single();

        if (updateError) {
          console.error("Gagal menyimpan resep dan HPP.", updateError);
          setError("Gagal menyimpan HPP ke menu. Coba lagi.");
          return;
        }
      }

      router.push("/produk");
      router.refresh();
    } catch (reason) {
      console.error("Gagal menyimpan resep dan HPP.", reason);
      setError("Gagal menyimpan HPP ke menu. Coba lagi.");
    } finally {
      setSedangSimpan(false);
    }
  }

  return (
    <main className="px-4 pt-3 pb-8 sm:px-8">
      <div className="flex flex-col gap-6">
          <section className="rounded-panel bg-white p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link
                  href="/produk"
                  aria-label="Kembali ke Produk"
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-krem text-tinta transition-colors duration-150 hover:bg-krem-tua"
                >
                  <ArrowLeft className="size-5" aria-hidden />
                </Link>
                <h1 className="text-[22px] font-bold">
                  {mode === "tambah" ? "Tambah menu" : "Ubah menu"}
                </h1>
              </div>
              {mode === "ubah" && (
                <MenuArt jenis={detail.ilustrasi} className="size-14 shrink-0" />
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <label htmlFor="detail-nama" className="flex min-w-0 flex-col gap-2 text-[15px] font-semibold">
                Nama menu
                <input
                  id="detail-nama"
                  type="text"
                  value={detail.nama}
                  onChange={(event) => ubahDetail("nama", event.currentTarget.value)}
                  placeholder="Contoh: Es Kopi Susu"
                  className="h-[52px] w-full min-w-0 rounded-full border-[1.5px] border-hijau bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
                />
              </label>
              <label htmlFor="detail-kategori" className="flex min-w-0 flex-col gap-2 text-[15px] font-semibold">
                Kategori
                <input
                  id="detail-kategori"
                  type="text"
                  list="hpp-daftar-kategori"
                  value={detail.kategori}
                  onChange={(event) => ubahDetail("kategori", event.currentTarget.value)}
                  placeholder="Contoh: Kopi"
                  className="h-[52px] w-full min-w-0 rounded-full border-[1.5px] border-hijau bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
                />
                <datalist id="hpp-daftar-kategori">
                  {saranKategori.map((kategori) => (
                    <option key={kategori} value={kategori} />
                  ))}
                </datalist>
              </label>
              <label htmlFor="detail-harga" className="flex min-w-0 flex-col gap-2 text-[15px] font-semibold">
                Harga jual
                <input
                  id="detail-harga"
                  type="text"
                  inputMode="numeric"
                  value={detail.harga}
                  onChange={(event) =>
                    ubahDetail("harga", event.currentTarget.value.replace(/\D/g, ""))
                  }
                  placeholder="20000"
                  className="h-[52px] w-full min-w-0 rounded-full border-[1.5px] border-hijau bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
                />
                <span className="text-sm font-normal text-abu">Tanpa titik, misalnya 20000</span>
                {hargaDiBawahHpp && (
                  <span className="text-sm font-semibold text-merah">
                    Harga jual di bawah HPP, setiap penjualan merugi.
                  </span>
                )}
              </label>
              <label htmlFor="detail-hpp" className="flex min-w-0 flex-col gap-2 text-[15px] font-semibold">
                HPP (boleh kosong)
                <input
                  id="detail-hpp"
                  type="text"
                  inputMode="numeric"
                  value={detail.hpp}
                  onChange={(event) =>
                    ubahDetail("hpp", event.currentTarget.value.replace(/\D/g, ""))
                  }
                  placeholder="Contoh: 10000"
                  className="h-[52px] w-full min-w-0 rounded-full border-[1.5px] border-hijau bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
                />
                <span className="text-sm font-normal text-abu">Kosongkan jika belum tahu</span>
              </label>
              <label htmlFor="detail-stok" className="flex min-w-0 flex-col gap-2 text-[15px] font-semibold">
                Stok
                <input
                  id="detail-stok"
                  type="text"
                  inputMode="numeric"
                  value={detail.stok}
                  onChange={(event) =>
                    ubahDetail("stok", event.currentTarget.value.replace(/\D/g, ""))
                  }
                  placeholder="20"
                  className="h-[52px] w-full min-w-0 rounded-full border-[1.5px] border-hijau bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
                />
              </label>
            </div>

            <fieldset className="mt-5 flex flex-col gap-2.5">
              <legend className="mb-2.5 text-[15px] font-semibold">Ilustrasi</legend>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5">
                {DAFTAR_ILUSTRASI.map((ilustrasi) => (
                  <label
                    key={ilustrasi.jenis}
                    className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-thumb border-[1.5px] p-2 transition-colors duration-150 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-mustard ${
                      detail.ilustrasi === ilustrasi.jenis
                        ? "border-hijau bg-hijau-muda"
                        : "border-garis-muda bg-baris"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ilustrasi-menu"
                      value={ilustrasi.jenis}
                      checked={detail.ilustrasi === ilustrasi.jenis}
                      onChange={() => ubahDetail("ilustrasi", ilustrasi.jenis)}
                      className="sr-only"
                    />
                    <MenuArt jenis={ilustrasi.jenis} className="size-14" />
                    <span className="text-center text-[13px] font-semibold">
                      {ilustrasi.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {errorMenu && (
              <p role="alert" className="mt-4 text-sm font-semibold text-merah">
                {errorMenu}
              </p>
            )}
            {infoMenu && (
              <p role="status" className="mt-4 text-sm font-semibold text-hijau">
                {infoMenu}
              </p>
            )}

            {mode === "ubah" && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={sedangSimpanMenu || sedangSimpan || sedangHapusMenu}
                  onClick={simpanDetailMenu}
                  className="flex min-h-14 items-center rounded-full bg-hijau px-7 text-base font-bold text-white transition-colors duration-150 hover:bg-hijau-tua disabled:bg-nonaktif"
                >
                  {sedangSimpanMenu ? "Menyimpan..." : "Simpan detail menu"}
                </button>
                {konfirmasiHapusMenu ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[15px] font-semibold text-merah">
                      Hapus menu ini?
                    </span>
                    <button
                      type="button"
                      disabled={sedangHapusMenu || sedangSimpanMenu}
                      onClick={hapusMenu}
                      className="flex min-h-11 items-center rounded-full bg-merah-terang px-[18px] text-[15px] font-semibold text-white disabled:bg-nonaktif"
                    >
                      {sedangHapusMenu ? "Menghapus..." : "Ya, hapus menu ini"}
                    </button>
                    <button
                      type="button"
                      disabled={sedangHapusMenu}
                      onClick={() => setKonfirmasiHapusMenu(false)}
                      className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau hover:bg-hijau-muda"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={sedangSimpanMenu || sedangSimpan}
                    onClick={() => setKonfirmasiHapusMenu(true)}
                    className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau hover:bg-hijau-muda"
                  >
                    Hapus menu
                  </button>
                )}
              </div>
            )}
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
          <section className="rounded-panel bg-white p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-bold">Resep dan hitung HPP</h2>
            <p className="mt-1 text-sm text-tinta-2">
              Masukkan porsi produksi, bahan, dan biaya lainnya.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputAngka
              id="porsi"
              label="Porsi per produksi"
              value={resep.porsi}
              min={1}
              step={1}
              onChange={(porsi) => ubahResep("porsi", porsi)}
            />
            <InputAngka
              id="margin"
              label="Target margin (%)"
              value={resep.margin}
              max={95}
              onChange={(margin) => ubahResep("margin", margin)}
            />
          </div>

          <div className="mt-7 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Bahan</h2>
            <span className="text-sm text-abu">{resep.bahan.length} bahan</span>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            {resep.bahan.map((bahan, index) => {
              const biaya = biayaBahan(bahan);
              const satuanTidakCocok = !satuanCocok(
                bahan.satuan_beli,
                bahan.satuan_pakai
              );

              return (
                <div
                  key={index}
                  className="rounded-[22px] bg-baris p-4"
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
                    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-tinta-2">
                      Nama bahan
                      <input
                        type="text"
                        value={bahan.nama}
                        onChange={(event) =>
                          ubahBahan(index, { nama: event.currentTarget.value })
                        }
                        placeholder="Contoh: Kopi bubuk"
                        className="min-h-12 w-full rounded-[14px] border border-garis bg-white px-3 text-base font-medium text-tinta outline-none transition-colors placeholder:text-abu focus:border-hijau"
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={`Hapus bahan ${index + 1}`}
                      onClick={() => hapusBahan(index)}
                      className="grid size-11 place-items-center rounded-full text-abu transition-colors duration-150 hover:bg-salmon hover:text-merah"
                    >
                      <X className="size-5" aria-hidden />
                    </button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <fieldset className="min-w-0">
                      <legend className="mb-1.5 text-sm font-semibold text-tinta-2">
                        Beli
                      </legend>
                      <div className="grid grid-cols-[minmax(0,1fr)_minmax(68px,0.7fr)_minmax(78px,0.8fr)] items-end gap-2">
                        <InputAngka
                          id={`harga-beli-${index}`}
                          label="Harga (Rp)"
                          value={bahan.harga_beli}
                          onChange={(harga_beli) => ubahBahan(index, { harga_beli })}
                        />
                        <InputAngka
                          id={`jumlah-beli-${index}`}
                          label="Jumlah"
                          value={bahan.jumlah_beli}
                          onChange={(jumlah_beli) => ubahBahan(index, { jumlah_beli })}
                        />
                        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-tinta-2">
                          Satuan
                          <select
                            aria-label={`Satuan beli bahan ${index + 1}`}
                            value={bahan.satuan_beli}
                            onChange={(event) =>
                              ubahBahan(index, {
                                satuan_beli: event.currentTarget.value as Satuan,
                              })
                            }
                            className="min-h-12 w-full rounded-[14px] border border-garis bg-white px-2 text-base font-medium text-tinta outline-none focus:border-hijau"
                          >
                            {DAFTAR_SATUAN.map((satuan) => (
                              <option key={satuan} value={satuan}>{satuan}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </fieldset>

                    <fieldset className="min-w-0">
                      <legend className="mb-1.5 text-sm font-semibold text-tinta-2">
                        Dipakai
                      </legend>
                      <div className="grid grid-cols-[minmax(0,1fr)_minmax(78px,0.8fr)] items-end gap-2">
                        <InputAngka
                          id={`dipakai-${index}`}
                          label="Jumlah"
                          value={bahan.dipakai}
                          onChange={(dipakai) => ubahBahan(index, { dipakai })}
                        />
                        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-tinta-2">
                          Satuan
                          <select
                            aria-label={`Satuan pakai bahan ${index + 1}`}
                            value={bahan.satuan_pakai}
                            onChange={(event) =>
                              ubahBahan(index, {
                                satuan_pakai: event.currentTarget.value as Satuan,
                              })
                            }
                            className="min-h-12 w-full rounded-[14px] border border-garis bg-white px-2 text-base font-medium text-tinta outline-none focus:border-hijau"
                          >
                            {DAFTAR_SATUAN.map((satuan) => (
                              <option key={satuan} value={satuan}>{satuan}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </fieldset>
                  </div>
                  <p className="mt-3 text-sm text-tinta-2">
                    Biaya bahan:{" "}
                    <span className="font-bold tabular-nums">
                      {satuanTidakCocok ? "—" : rupiah(biaya ?? 0)}
                    </span>
                  </p>
                  {satuanTidakCocok && (
                    <p role="alert" className="mt-1 text-sm font-semibold text-merah">
                      Satuan beli dan pakai harus sejenis.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={tambahBahan}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-hijau px-5 text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda"
          >
            <Plus className="size-4" aria-hidden />
            Tambah bahan
          </button>

          <h2 className="mt-7 text-xl font-bold">Biaya produksi</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <InputAngka
              id="tenaga-kerja"
              label="Tenaga kerja (Rp)"
              value={resep.tenaga_kerja}
              onChange={(tenaga_kerja) => ubahResep("tenaga_kerja", tenaga_kerja)}
            />
            <InputAngka
              id="biaya-lain"
              label="Biaya lain (Rp)"
              value={resep.biaya_lain}
              onChange={(biaya_lain) => ubahResep("biaya_lain", biaya_lain)}
            />
          </div>
        </section>

        <aside className="relative overflow-hidden rounded-panel bg-hijau p-5 text-white sm:p-7">
          <KategoriArt
            jenis="semua"
            className="pointer-events-none absolute -top-20 -right-20 size-60 text-hijau-motif"
          />
          <div className="relative">
            <h2 className="text-2xl font-extrabold">Rincian HPP</h2>
            <p className="mt-1 text-sm text-mint">{detail.nama || "Menu baru"}</p>

            <div className="mt-6 flex flex-col gap-3 border-b border-hijau-garis pb-5">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-mint">Total bahan</span>
                <span className="font-semibold tabular-nums">
                  {adaSatuanTidakCocok ? "—" : rupiah(totalBahanResep)}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-mint">Tenaga kerja</span>
                <span className="font-semibold tabular-nums">{rupiah(resep.tenaga_kerja)}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-mint">Biaya lain</span>
                <span className="font-semibold tabular-nums">{rupiah(resep.biaya_lain)}</span>
              </div>
              <div className="flex justify-between gap-4 pt-1 text-base font-bold">
                <span>Total produksi</span>
                <span className="tabular-nums">
                  {adaSatuanTidakCocok ? "—" : rupiah(totalBiaya)}
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="rounded-[22px] bg-hijau-tua p-4">
                <p className="text-sm text-mint">HPP per porsi</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">
                  {adaSatuanTidakCocok ? "—" : rupiah(hpp)}
                </p>
              </div>
              <div className="rounded-[22px] bg-hijau-tua p-4">
                <p className="text-sm text-mint">Laba per porsi</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">
                  {adaSatuanTidakCocok ? "—" : rupiah(laba)}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-[24px] bg-mustard p-5 text-tinta">
              <p className="text-sm font-semibold">Harga jual disarankan</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums">
                {adaSatuanTidakCocok ? "—" : rupiah(hargaSaran)}
              </p>
              <p className="mt-1 text-sm">Dengan target margin {resep.margin}%</p>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-[14px] bg-salmon px-4 py-3 text-sm font-semibold text-merah">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={sedangSimpan || sedangSimpanMenu || sedangHapusMenu}
              onClick={simpanHpp}
              className="mt-5 flex min-h-14 w-full items-center gap-3 rounded-full bg-white px-2 py-1.5 text-left text-[15px] font-bold text-hijau transition-colors duration-150 hover:bg-hijau-muda disabled:opacity-60"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-hijau text-white">
                <Check className="size-5" aria-hidden />
              </span>
              <span className="flex-1 text-center">
                {sedangSimpan
                  ? "Menyimpan..."
                  : mode === "tambah"
                    ? "Simpan menu dan HPP"
                    : "Simpan HPP ke menu"}
              </span>
              <span className="size-11 shrink-0" aria-hidden />
            </button>
            {mode === "tambah" && (
              <button
                type="button"
                disabled={sedangSimpanMenu || sedangSimpan}
                onClick={simpanMenuTanpaResep}
                className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full border border-white/50 px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-hijau-tua disabled:opacity-60"
              >
                {sedangSimpanMenu ? "Menyimpan..." : "Simpan menu tanpa resep"}
              </button>
            )}
          </div>
        </aside>
      </div>
      </div>
    </main>
  );
}
