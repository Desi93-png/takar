"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronUp, Search, ShoppingCart } from "lucide-react";
import type { JenisKategori } from "@/components/ilustrasi/KategoriArt";
import type { JenisMenu } from "@/components/ilustrasi/MenuArt";
import { KartuKategori, type StatusKategori } from "@/components/ui/KartuKategori";
import { KartuMenu } from "@/components/ui/KartuMenu";
import {
  PanelStruk,
  type ItemPesanan,
  type JenisPesanan,
} from "@/components/ui/PanelStruk";
import { rupiah } from "@/lib/format";
import { stokSedikit, totalStruk } from "@/lib/hitung";
import { createClient } from "@/lib/supabase/client";

const PETA_JENIS_KATEGORI: Record<string, JenisKategori> = {
  Semua: "semua",
  Kopi: "kopi",
  "Non-kopi": "non-kopi",
  Makanan: "makanan",
};

export type ProdukKasir = {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  hpp: number | null;
  stok: number;
  ilustrasi: JenisMenu;
};

function ambilNomorTransaksi(data: unknown): number | null {
  if (typeof data !== "object" || data === null || !("nomor" in data)) {
    return null;
  }

  const nomor = data.nomor;
  return typeof nomor === "number" && Number.isSafeInteger(nomor) && nomor > 0
    ? nomor
    : null;
}

export function KasirClient({
  menu,
  nomorTransaksiAwal,
}: {
  menu: ProdukKasir[];
  nomorTransaksiAwal: number;
}) {
  const router = useRouter();
  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [cari, setCari] = useState("");
  const [struk, setStruk] = useState<ItemPesanan[]>([]);
  const [jenisPesanan, setJenisPesanan] = useState<JenisPesanan>("Makan di sini");
  const [namaPembeli, setNamaPembeli] = useState("");
  const [uangDipilih, setUangDipilih] = useState<number | null>(null);
  const [nominalLain, setNominalLain] = useState("");
  const [nomorTransaksi, setNomorTransaksi] = useState(nomorTransaksiAwal);
  const [pesanTersimpan, setPesanTersimpan] = useState<string | null>(null);
  const [errorTransaksi, setErrorTransaksi] = useState<string | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [strukTerbuka, setStrukTerbuka] = useState(false);

  useEffect(() => {
    if (!strukTerbuka) return;

    const overflowSebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tutupDenganEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStrukTerbuka(false);
    };
    window.addEventListener("keydown", tutupDenganEscape);

    return () => {
      document.body.style.overflow = overflowSebelumnya;
      window.removeEventListener("keydown", tutupDenganEscape);
    };
  }, [strukTerbuka]);

  const daftarKategori = useMemo(() => {
    const unik: string[] = [];
    for (const item of menu) {
      if (!unik.includes(item.kategori)) {
        unik.push(item.kategori);
      }
    }

    const hasil: {
      nama: string;
      jumlahMenu: number;
      jenis: JenisKategori;
      status: StatusKategori;
    }[] = [
      {
        nama: "Semua",
        jumlahMenu: menu.length,
        jenis: "semua",
        status: "Semua menu",
      },
    ];

    for (const nama of unik) {
      const isi = menu.filter((m) => m.kategori === nama);
      const perluRestok = isi.some((m) => stokSedikit(m.stok));
      hasil.push({
        nama,
        jumlahMenu: isi.length,
        jenis: PETA_JENIS_KATEGORI[nama] ?? "semua",
        status: perluRestok ? "Perlu restok" : "Tersedia",
      });
    }

    return hasil;
  }, [menu]);

  const menuTampil = useMemo(() => {
    const kueri = cari.trim().toLowerCase();
    return menu.filter((item) => {
      const cocokKategori = kategoriAktif === "Semua" || item.kategori === kategoriAktif;
      const cocokCari = kueri === "" || item.nama.toLowerCase().includes(kueri);
      return cocokKategori && cocokCari;
    });
  }, [menu, kategoriAktif, cari]);

  const jumlahDiStruk = useMemo(() => {
    const peta = new Map<string, number>();
    for (const item of struk) {
      peta.set(item.productId, item.jumlah);
    }
    return peta;
  }, [struk]);

  function tambahMenu(item: ProdukKasir) {
    if (sedangMenyimpan || item.stok <= 0) return;
    setPesanTersimpan(null);
    setErrorTransaksi(null);
    setStruk((prev) => {
      const ada = prev.find((i) => i.productId === item.id);
      if (ada) {
        if (ada.jumlah >= item.stok) return prev;
        return prev.map((i) =>
          i.productId === item.id ? { ...i, jumlah: i.jumlah + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: item.id,
          nama: item.nama,
          harga: item.harga,
          hpp: item.hpp,
          stok: item.stok,
          ilustrasi: item.ilustrasi,
          jumlah: 1,
        },
      ];
    });
  }

  function tambahItemStruk(productId: string) {
    setErrorTransaksi(null);
    setStruk((prev) =>
      prev.map((i) =>
        i.productId === productId && i.jumlah < i.stok
          ? { ...i, jumlah: i.jumlah + 1 }
          : i
      )
    );
  }

  function kurangiItemStruk(productId: string) {
    setErrorTransaksi(null);
    const item = struk.find((i) => i.productId === productId);
    if (struk.length === 1 && item?.jumlah === 1) {
      setStrukTerbuka(false);
    }
    setStruk((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, jumlah: i.jumlah - 1 } : i
        )
        .filter((i) => i.jumlah > 0)
    );
  }

  function pilihUang(nominal: number) {
    setErrorTransaksi(null);
    setUangDipilih(nominal);
    setNominalLain("");
  }

  function ubahNominalLain(nilai: string) {
    setErrorTransaksi(null);
    setNominalLain(nilai);
    if (nilai !== "") {
      setUangDipilih(null);
    }
  }

  async function simpanTransaksi() {
    setErrorTransaksi(null);
    const uangDiterima =
      nominalLain.trim() !== "" ? Number(nominalLain) : uangDipilih;
    const total = totalStruk(struk);

    if (
      struk.length === 0 ||
      uangDiterima === null ||
      !Number.isSafeInteger(uangDiterima) ||
      uangDiterima < total ||
      uangDiterima > 2_147_483_647
    ) {
      setErrorTransaksi("Periksa kembali pesanan dan uang yang diterima.");
      return;
    }

    setSedangMenyimpan(true);

    try {
      const supabase = createClient();
      const { data, error: simpanError } = await supabase.rpc(
        "simpan_transaksi",
        {
          p_jenis: jenisPesanan,
          p_nama_pembeli: namaPembeli,
          p_uang_diterima: uangDiterima,
          p_items: struk.map((item) => ({
            product_id: item.productId,
            jumlah: item.jumlah,
          })),
        }
      );

      if (simpanError) {
        setErrorTransaksi(simpanError.message);
        return;
      }

      const nomorTersimpan = ambilNomorTransaksi(data);
      if (nomorTersimpan === null) {
        setErrorTransaksi(
          "Nomor transaksi tidak dapat dibaca. Periksa transaksi sebelum mencoba lagi."
        );
        return;
      }

      setPesanTersimpan(
        `Transaksi #${String(nomorTersimpan).padStart(3, "0")} tersimpan.`
      );
      setStrukTerbuka(false);
      setStruk([]);
      setJenisPesanan("Makan di sini");
      setNamaPembeli("");
      setUangDipilih(null);
      setNominalLain("");
      setNomorTransaksi(nomorTersimpan + 1);
      router.refresh();
    } catch (reason) {
      console.error("Gagal menyimpan transaksi.", reason);
      setErrorTransaksi("Transaksi gagal disimpan. Coba lagi.");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  return (
    <main className="flex flex-wrap items-start gap-4 px-4 pt-3 pb-32 sm:gap-6 sm:px-8">
      <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        {menu.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-panel bg-white p-7">
            <h2 className="text-[22px] font-bold">Belum ada menu di tokomu.</h2>
            <p className="text-base text-tinta-2">
              Tambah menu dulu di halaman Produk.
            </p>
            <Link
              href="/produk"
              className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda"
            >
              Ke halaman Produk
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <label htmlFor="cari-menu" className="sr-only">
                Cari menu
              </label>
              <div className="flex h-[60px] items-center gap-3 rounded-full border-[1.5px] border-hijau bg-white px-[22px] focus-within:ring-[3px] focus-within:ring-mustard">
                <Search aria-hidden className="size-5 shrink-0 text-hijau" strokeWidth={2} />
                <input
                  id="cari-menu"
                  type="search"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  placeholder="Cari menu"
                  className="w-full bg-transparent text-base text-tinta placeholder:text-abu outline-none"
                />
              </div>
            </div>

            <div
              aria-label="Kategori menu"
              className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5"
            >
              {daftarKategori.map((kat) => (
                <KartuKategori
                  key={kat.nama}
                  nama={kat.nama}
                  jumlahMenu={kat.jumlahMenu}
                  jenis={kat.jenis}
                  status={kat.status}
                  aktif={kategoriAktif === kat.nama}
                  onClick={() => setKategoriAktif(kat.nama)}
                />
              ))}
            </div>

            {menuTampil.length > 0 ? (
              <div
                aria-label="Daftar menu"
                className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3.5"
              >
                {menuTampil.map((item) => (
                  <KartuMenu
                    key={item.id}
                    menu={item}
                    jumlah={jumlahDiStruk.get(item.id) ?? 0}
                    disabled={sedangMenyimpan}
                    onTambah={() => tambahMenu(item)}
                    onKurangi={() => kurangiItemStruk(item.id)}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-panel bg-white p-7 text-base text-abu">
                Tidak ada menu yang cocok.
              </p>
            )}
          </>
        )}
      </section>

      {struk.length > 0 && (
        <>
          {!strukTerbuka && (
            <button
              type="button"
              aria-label={`Buka struk transaksi, ${struk.reduce((jumlah, item) => jumlah + item.jumlah, 0)} item, total ${rupiah(totalStruk(struk))}`}
              onClick={() => setStrukTerbuka(true)}
              className="fixed left-4 right-4 z-40 flex min-h-[68px] items-center gap-3 rounded-full border border-hijau bg-white px-4 py-2 text-left shadow-[0_8px_28px_rgba(24,35,28,0.2)] transition-transform duration-150 hover:-translate-y-0.5 sm:left-auto sm:right-6 sm:w-[360px] sm:max-w-[calc(100vw-3rem)]"
              style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-hijau text-white">
                <ShoppingCart aria-hidden className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold text-tinta">
                  Lihat pesanan ·{" "}
                  {struk.reduce((jumlah, item) => jumlah + item.jumlah, 0)} item
                </span>
                <span className="truncate text-base font-bold text-hijau tabular-nums">
                  {rupiah(totalStruk(struk))}
                </span>
              </span>
              <ChevronUp aria-hidden className="size-5 shrink-0 text-hijau" />
            </button>
          )}

          {strukTerbuka && (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/45 p-3 sm:items-center sm:p-5"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setStrukTerbuka(false);
                }
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="judul-struk-transaksi"
                className="max-h-[88dvh] w-full max-w-[440px] overflow-y-auto overscroll-contain rounded-panel bg-white shadow-2xl"
              >
                <PanelStruk
                  nomorTransaksi={nomorTransaksi}
                  items={struk}
                  jenisPesanan={jenisPesanan}
                  onUbahJenisPesanan={(jenis) => {
                    setErrorTransaksi(null);
                    setJenisPesanan(jenis);
                  }}
                  namaPembeli={namaPembeli}
                  onUbahNamaPembeli={(nama) => {
                    setErrorTransaksi(null);
                    setNamaPembeli(nama);
                  }}
                  onTambahItem={tambahItemStruk}
                  onKurangiItem={kurangiItemStruk}
                  uangDipilih={uangDipilih}
                  onPilihUang={pilihUang}
                  nominalLain={nominalLain}
                  onUbahNominalLain={ubahNominalLain}
                  pesanTersimpan={pesanTersimpan}
                  errorTransaksi={errorTransaksi}
                  sedangMenyimpan={sedangMenyimpan}
                  onSimpanTransaksi={simpanTransaksi}
                  onClose={() => setStrukTerbuka(false)}
                />
              </div>
            </div>
          )}
        </>
      )}
      {pesanTersimpan && struk.length === 0 && (
        <p
          role="status"
          className="fixed bottom-4 left-4 right-4 z-40 rounded-full bg-hijau px-4 py-3 text-center text-sm font-semibold text-white shadow-lg sm:left-auto sm:right-6 sm:w-[360px] sm:max-w-[calc(100vw-3rem)]"
          style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          {pesanTersimpan}
        </p>
      )}
    </main>
  );
}
