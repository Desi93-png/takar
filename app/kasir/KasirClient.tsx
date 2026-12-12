"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { JenisKategori } from "@/components/ilustrasi/KategoriArt";
import { KartuKategori, type StatusKategori } from "@/components/ui/KartuKategori";
import { KartuMenu } from "@/components/ui/KartuMenu";
import {
  PanelStruk,
  type ItemPesanan,
  type JenisPesanan,
} from "@/components/ui/PanelStruk";
import type { MenuContoh } from "@/lib/data-contoh";
import { stokSedikit } from "@/lib/hitung";

const PETA_JENIS_KATEGORI: Record<string, JenisKategori> = {
  Semua: "semua",
  Kopi: "kopi",
  "Non-kopi": "non-kopi",
  Makanan: "makanan",
};

export function KasirClient({ menu }: { menu: MenuContoh[] }) {
  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [cari, setCari] = useState("");
  const [struk, setStruk] = useState<ItemPesanan[]>([]);
  const [jenisPesanan, setJenisPesanan] = useState<JenisPesanan>("Makan di sini");
  const [namaPembeli, setNamaPembeli] = useState("");
  const [uangDipilih, setUangDipilih] = useState<number | null>(null);
  const [nominalLain, setNominalLain] = useState("");
  const [nomorTransaksi, setNomorTransaksi] = useState(1);
  const [pesanTersimpan, setPesanTersimpan] = useState<string | null>(null);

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
      peta.set(item.nama, item.jumlah);
    }
    return peta;
  }, [struk]);

  function tambahMenu(item: MenuContoh) {
    if (item.stok <= 0) return;
    setPesanTersimpan(null);
    setStruk((prev) => {
      const ada = prev.find((i) => i.nama === item.nama);
      if (ada) {
        if (ada.jumlah >= item.stok) return prev;
        return prev.map((i) =>
          i.nama === item.nama ? { ...i, jumlah: i.jumlah + 1 } : i
        );
      }
      return [
        ...prev,
        {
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

  function tambahItemStruk(nama: string) {
    setStruk((prev) =>
      prev.map((i) =>
        i.nama === nama && i.jumlah < i.stok ? { ...i, jumlah: i.jumlah + 1 } : i
      )
    );
  }

  function kurangiItemStruk(nama: string) {
    setStruk((prev) =>
      prev
        .map((i) => (i.nama === nama ? { ...i, jumlah: i.jumlah - 1 } : i))
        .filter((i) => i.jumlah > 0)
    );
  }

  function pilihUang(nominal: number) {
    setUangDipilih(nominal);
    setNominalLain("");
  }

  function ubahNominalLain(nilai: string) {
    setNominalLain(nilai);
    if (nilai !== "") {
      setUangDipilih(null);
    }
  }

  function simpanTransaksi() {
    const nomorTeks = String(nomorTransaksi).padStart(3, "0");
    setPesanTersimpan(`Transaksi #${nomorTeks} tersimpan.`);
    setStruk([]);
    setJenisPesanan("Makan di sini");
    setNamaPembeli("");
    setUangDipilih(null);
    setNominalLain("");
    setNomorTransaksi((n) => n + 1);
  }

  return (
    <main className="flex flex-wrap items-start gap-6 px-8 pt-3 pb-8">
      <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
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
                key={item.nama}
                menu={item}
                jumlah={jumlahDiStruk.get(item.nama) ?? 0}
                onTambah={() => tambahMenu(item)}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-panel bg-white p-7 text-base text-abu">
            Tidak ada menu yang cocok.
          </p>
        )}
      </section>

      <PanelStruk
        nomorTransaksi={nomorTransaksi}
        items={struk}
        jenisPesanan={jenisPesanan}
        onUbahJenisPesanan={setJenisPesanan}
        namaPembeli={namaPembeli}
        onUbahNamaPembeli={setNamaPembeli}
        onTambahItem={tambahItemStruk}
        onKurangiItem={kurangiItemStruk}
        uangDipilih={uangDipilih}
        onPilihUang={pilihUang}
        nominalLain={nominalLain}
        onUbahNominalLain={ubahNominalLain}
        pesanTersimpan={pesanTersimpan}
        onSimpanTransaksi={simpanTransaksi}
      />
    </main>
  );
}
