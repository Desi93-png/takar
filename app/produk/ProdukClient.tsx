"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { KategoriArt } from "@/components/ilustrasi/KategoriArt";
import { MenuArt, type JenisMenu } from "@/components/ilustrasi/MenuArt";
import { FormMenu, type DataFormMenu } from "@/components/ui/FormMenu";
import { TombolSedang } from "@/components/ui/TombolSedang";
import { MENU } from "@/lib/data-contoh";
import { rupiah } from "@/lib/format";
import { marginPersen, marginRendah, stokSedikit } from "@/lib/hitung";
import { createClient } from "@/lib/supabase/client";

export type Produk = {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  hpp: number | null;
  stok: number;
  ilustrasi: JenisMenu;
};

type FormMode =
  | null
  | { jenis: "tambah" }
  | { jenis: "ubah"; produk: Produk };

export function ProdukClient({ produkAwal }: { produkAwal: Produk[] }) {
  const router = useRouter();
  const [produk, setProduk] = useState<Produk[]>(produkAwal);
  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [sedangIsiContoh, setSedangIsiContoh] = useState(false);
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [sedangHapus, setSedangHapus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const kategoriUnik = useMemo(() => {
    const unik: string[] = [];
    for (const item of produk) {
      if (!unik.includes(item.kategori)) {
        unik.push(item.kategori);
      }
    }
    return unik;
  }, [produk]);

  const daftarKategori = useMemo(
    () => ["Semua", ...kategoriUnik],
    [kategoriUnik]
  );

  const produkTampil = useMemo(() => {
    if (kategoriAktif === "Semua") return produk;
    return produk.filter((p) => p.kategori === kategoriAktif);
  }, [produk, kategoriAktif]);

  async function handleIsiContoh() {
    setError(null);
    setSedangIsiContoh(true);

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("products")
        .insert(
          MENU.map((m) => ({
            nama: m.nama,
            kategori: m.kategori,
            harga: m.harga,
            hpp: m.hpp,
            stok: m.stok,
            ilustrasi: m.ilustrasi,
          }))
        )
        .select("id, nama, kategori, harga, hpp, stok, ilustrasi");

      if (insertError || !data?.length) {
        setError("Gagal mengisi menu contoh. Coba lagi.");
        return;
      }

      setProduk(data as Produk[]);
      router.refresh();
    } catch (reason) {
      console.error("Gagal mengisi menu contoh.", reason);
      setError("Gagal mengisi menu contoh. Coba lagi.");
    } finally {
      setSedangIsiContoh(false);
    }
  }

  function bukaTambah() {
    setErrorForm(null);
    setFormMode({ jenis: "tambah" });
  }

  function bukaUbah(item: Produk) {
    setErrorForm(null);
    setFormMode({ jenis: "ubah", produk: item });
  }

  function tutupForm() {
    setErrorForm(null);
    setFormMode(null);
  }

  async function handleSimpanForm(dataForm: DataFormMenu) {
    if (!formMode) return;
    setErrorForm(null);
    setSedangSimpan(true);

    const supabase = createClient();

    if (formMode.jenis === "tambah") {
      const { data, error: insertError } = await supabase
        .from("products")
        .insert(dataForm)
        .select("id, nama, kategori, harga, hpp, stok, ilustrasi")
        .single();

      setSedangSimpan(false);

      if (insertError || !data) {
        setErrorForm("Gagal menyimpan menu baru. Coba lagi.");
        return;
      }

      setProduk((prev) => [...prev, data as Produk]);
      setFormMode(null);
      router.refresh();
      return;
    }

    const idTarget = formMode.produk.id;
    const { data, error: updateError } = await supabase
      .from("products")
      .update(dataForm)
      .eq("id", idTarget)
      .select("id, nama, kategori, harga, hpp, stok, ilustrasi")
      .single();

    setSedangSimpan(false);

    if (updateError || !data) {
      setErrorForm("Gagal memperbarui menu. Coba lagi.");
      return;
    }

    setProduk((prev) =>
      prev.map((p) => (p.id === idTarget ? (data as Produk) : p))
    );
    setKategoriAktif((aktif) =>
      aktif === formMode.produk.kategori &&
      data.kategori !== formMode.produk.kategori &&
      produk.filter((p) => p.kategori === formMode.produk.kategori).length === 1
        ? "Semua"
        : aktif
    );
    setFormMode(null);
    router.refresh();
  }

  async function handleHapusMenu() {
    if (!formMode || formMode.jenis !== "ubah") return;
    setErrorForm(null);
    setSedangHapus(true);

    const idTarget = formMode.produk.id;
    const kategoriTarget = formMode.produk.kategori;
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", idTarget)
      .select("id")
      .single();

    setSedangHapus(false);

    if (deleteError) {
      setErrorForm("Gagal menghapus menu. Coba lagi.");
      return;
    }

    setProduk((prev) => prev.filter((p) => p.id !== idTarget));
    setKategoriAktif((aktif) =>
      aktif === kategoriTarget &&
      produk.filter((p) => p.kategori === kategoriTarget).length === 1
        ? "Semua"
        : aktif
    );
    setFormMode(null);
    router.refresh();
  }

  return (
    <main className="flex flex-col gap-6 px-4 pt-3 pb-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.5px] md:text-[40px]">
            Produk
          </h1>
          <span className="text-base text-abu tabular-nums">{produk.length} menu</span>
        </div>

        {formMode === null && (
          <TombolSedang label="Tambah menu" onClick={bukaTambah} />
        )}
      </div>

      {formMode !== null && (
        <FormMenu
          key={formMode.jenis === "ubah" ? formMode.produk.id : "tambah"}
          mode={formMode.jenis}
          awal={formMode.jenis === "ubah" ? formMode.produk : undefined}
          saranKategori={kategoriUnik}
          sedangSimpan={sedangSimpan}
          sedangHapus={sedangHapus}
          errorServer={errorForm}
          onTutup={tutupForm}
          onSimpan={handleSimpanForm}
          onHapus={handleHapusMenu}
        />
      )}

      {produk.length === 0 ? (
        <div className="relative flex flex-col items-start gap-4 overflow-hidden rounded-panel bg-white p-7">
          <KategoriArt
            jenis="semua"
            className="pointer-events-none absolute -right-10 -bottom-12 size-56 text-garis-muda"
          />
          <h2 className="relative text-[22px] font-bold">Belum ada menu di tokomu.</h2>
          <p className="relative max-w-[460px] text-base text-tinta-2">
            Pakai menu yang sudah kamu siapkan di Camp 1, atau tambah satu per satu.
          </p>
          <div className="relative flex flex-wrap gap-3">
            <button
              type="button"
              disabled={sedangIsiContoh}
              onClick={handleIsiContoh}
              className="flex min-h-14 items-center gap-3 rounded-full bg-mustard py-1.5 pr-[22px] pl-1.5 text-base font-bold text-tinta transition-colors duration-150 disabled:opacity-60"
            >
              <span className="grid size-11 place-items-center rounded-full bg-white text-tinta">
                <Sparkles className="size-5" strokeWidth={2} />
              </span>
              {sedangIsiContoh ? "Menyimpan..." : "Isi dengan menu contoh"}
            </button>
            {formMode === null && (
              <TombolSedang label="Tambah menu" onClick={bukaTambah} />
            )}
          </div>
          {error && (
            <p role="alert" className="relative text-sm font-semibold text-merah">
              {error}
            </p>
          )}
        </div>
      ) : (
        <>
          <div
            role="group"
            aria-label="Filter kategori produk"
            className="flex flex-wrap gap-2"
          >
            {daftarKategori.map((kat) => {
              const aktif = kategoriAktif === kat;
              return (
                <button
                  key={kat}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setKategoriAktif(kat)}
                  className={`min-h-11 rounded-full px-5 text-[15px] font-semibold transition-colors duration-150 ${
                    aktif
                      ? "bg-tinta text-white"
                      : "bg-white text-tinta hover:bg-krem-tua"
                  }`}
                >
                  {kat}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto rounded-[30px] bg-white p-2.5">
            <table className="w-full min-w-[860px] border-separate border-spacing-y-1.5 text-base">
              <thead>
                <tr className="text-left text-sm text-abu">
                  <th className="px-4 py-2 font-semibold">Menu</th>
                  <th className="px-4 py-2 text-right font-semibold">Harga jual</th>
                  <th className="px-4 py-2 text-right font-semibold">HPP</th>
                  <th className="px-4 py-2 text-right font-semibold">Margin</th>
                  <th className="px-4 py-2 text-right font-semibold">Stok</th>
                  <th className="px-4 py-2 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {produkTampil.map((item, idx) => {
                  const margin = marginPersen(item.harga, item.hpp);
                  const rendah = marginRendah(margin);
                  const sedikit = stokSedikit(item.stok);

                  return (
                    <tr key={item.id} className={idx % 2 === 0 ? "bg-baris" : "bg-white"}>
                      <th scope="row" className="rounded-l-baris py-2 pr-4 pl-2 text-left font-bold">
                        <div className="flex items-center gap-3">
                          <div className="grid size-[60px] shrink-0 place-items-center rounded-thumb bg-krem-tua">
                            <MenuArt jenis={item.ilustrasi} className="size-12" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-base font-bold">{item.nama}</span>
                            <span className="text-sm font-normal text-abu">{item.kategori}</span>
                          </div>
                        </div>
                      </th>
                      <td className="px-4 py-2 text-right font-semibold tabular-nums">
                        {rupiah(item.harga)}
                      </td>
                      <td className="px-4 py-2 text-right text-tinta-2 tabular-nums">
                        {item.hpp !== null ? (
                          rupiah(item.hpp)
                        ) : (
                          <span className="inline-block rounded-full bg-krem-tua px-3 py-1.5 text-[13px] font-semibold text-abu">
                            -
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {margin === null ? (
                          <span className="inline-block rounded-full bg-krem-tua px-3 py-1.5 text-[13px] font-semibold text-abu">
                            -
                          </span>
                        ) : (
                          <span
                            className={`inline-block rounded-full px-3 py-1.5 text-[13px] font-semibold tabular-nums ${
                              rendah ? "bg-salmon text-merah" : "bg-hijau-muda text-hijau"
                            }`}
                          >
                            {margin}%
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <span
                          className={`inline-block rounded-full px-3 py-1.5 text-[13px] font-semibold tabular-nums ${
                            sedikit ? "bg-salmon text-merah" : "bg-krem-tua text-abu"
                          }`}
                        >
                          {item.stok}
                        </span>
                      </td>
                      <td className="rounded-r-baris px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => bukaUbah(item)}
                          className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda"
                        >
                          Ubah
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
