"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  DAFTAR_ILUSTRASI,
  MenuArt,
  type JenisMenu,
} from "@/components/ilustrasi/MenuArt";

export type DataFormMenu = {
  nama: string;
  kategori: string;
  harga: number;
  hpp: number | null;
  stok: number;
  ilustrasi: JenisMenu;
};

type FormMenuProps = {
  mode: "tambah" | "ubah";
  awal?: DataFormMenu;
  saranKategori: string[];
  sedangSimpan?: boolean;
  errorServer?: string | null;
  onTutup: () => void;
  onSimpan: (data: DataFormMenu) => void;
};

type ErrorForm = Partial<Record<"nama" | "kategori" | "harga" | "hpp" | "stok", string>>;

export function FormMenu({
  mode,
  awal,
  saranKategori,
  sedangSimpan = false,
  errorServer = null,
  onTutup,
  onSimpan,
}: FormMenuProps) {
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [kategori, setKategori] = useState(awal?.kategori ?? "");
  const [harga, setHarga] = useState(awal ? String(awal.harga) : "");
  const [hpp, setHpp] = useState(
    awal?.hpp !== null && awal?.hpp !== undefined ? String(awal.hpp) : ""
  );
  const [stok, setStok] = useState(awal ? String(awal.stok) : "");
  const [ilustrasi, setIlustrasi] = useState<JenisMenu>(
    awal?.ilustrasi ?? "kopi-susu"
  );
  const [errors, setErrors] = useState<ErrorForm>({});

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const err: ErrorForm = {};

    const namaTrim = nama.trim();
    const kategoriTrim = kategori.trim();
    const hargaTrim = harga.trim();
    const hppTrim = hpp.trim();
    const stokTrim = stok.trim();

    if (!namaTrim) {
      err.nama = "Nama menu wajib diisi.";
    }
    if (!kategoriTrim) {
      err.kategori = "Kategori wajib diisi.";
    }
    if (!/^\d+$/.test(hargaTrim)) {
      err.harga = "Harga jual wajib angka 0 atau lebih.";
    }
    if (hppTrim !== "" && !/^\d+$/.test(hppTrim)) {
      err.hpp = "HPP harus berupa angka 0 atau lebih.";
    }
    if (!/^\d+$/.test(stokTrim)) {
      err.stok = "Stok wajib angka 0 atau lebih.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    onSimpan({
      nama: namaTrim,
      kategori: kategoriTrim,
      harga: Number(hargaTrim),
      hpp: hppTrim === "" ? null : Number(hppTrim),
      stok: Number(stokTrim),
      ilustrasi,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-panel bg-white p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold">
          {mode === "tambah" ? "Tambah menu" : "Ubah menu"}
        </h2>
        <button
          type="button"
          aria-label="Tutup form"
          onClick={onTutup}
          className="grid size-11 place-items-center rounded-full bg-krem transition-colors duration-150 hover:bg-krem-tua"
        >
          <X className="size-5" strokeWidth={2} />
        </button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="menu-nama" className="text-[15px] font-semibold">
            Nama menu
          </label>
          <input
            id="menu-nama"
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Es Kopi Susu"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.nama ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.nama && <span className="text-sm text-merah">{errors.nama}</span>}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-kategori" className="text-[15px] font-semibold">
            Kategori
          </label>
          <input
            id="menu-kategori"
            type="text"
            list="daftar-kategori"
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            placeholder="Contoh: Kopi"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.kategori ? "border-merah" : "border-hijau"
            }`}
          />
          <datalist id="daftar-kategori">
            {saranKategori.map((kat) => (
              <option key={kat} value={kat} />
            ))}
          </datalist>
          {errors.kategori && (
            <span className="text-sm text-merah">{errors.kategori}</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-harga" className="text-[15px] font-semibold">
            Harga jual
          </label>
          <input
            id="menu-harga"
            type="text"
            inputMode="numeric"
            value={harga}
            onChange={(e) => setHarga(e.target.value.replace(/\D/g, ""))}
            placeholder="20000"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.harga ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.harga ? (
            <span className="text-sm text-merah">{errors.harga}</span>
          ) : (
            <span className="text-sm text-abu">Tanpa titik, misalnya 20000</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-hpp" className="text-[15px] font-semibold">
            HPP (boleh kosong)
          </label>
          <input
            id="menu-hpp"
            type="text"
            inputMode="numeric"
            value={hpp}
            onChange={(e) => setHpp(e.target.value.replace(/\D/g, ""))}
            placeholder="10000"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.hpp ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.hpp ? (
            <span className="text-sm text-merah">{errors.hpp}</span>
          ) : (
            <span className="text-sm text-abu">Tanpa titik, misalnya 10000</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-stok" className="text-[15px] font-semibold">
            Stok
          </label>
          <input
            id="menu-stok"
            type="text"
            inputMode="numeric"
            value={stok}
            onChange={(e) => setStok(e.target.value.replace(/\D/g, ""))}
            placeholder="20"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.stok ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.stok && <span className="text-sm text-merah">{errors.stok}</span>}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-[15px] font-semibold">Ilustrasi</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5">
          {DAFTAR_ILUSTRASI.map((il) => (
            <label
              key={il.jenis}
              className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-thumb border-[1.5px] p-2 transition-colors duration-150 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-mustard ${
                ilustrasi === il.jenis
                  ? "border-hijau bg-[#F6FAF3]"
                  : "border-garis-muda bg-baris"
              }`}
            >
              <input
                type="radio"
                name="ilustrasi"
                value={il.jenis}
                checked={ilustrasi === il.jenis}
                onChange={() => setIlustrasi(il.jenis)}
                className="sr-only"
              />
              <MenuArt jenis={il.jenis} className="size-14" />
              <span className="text-center text-[13px] font-semibold">{il.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {errorServer && (
        <p role="alert" className="text-sm font-semibold text-merah">
          {errorServer}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={sedangSimpan}
          className="flex min-h-14 items-center rounded-full bg-hijau px-7 text-base font-bold text-white transition-colors duration-150 hover:bg-hijau-tua disabled:bg-nonaktif"
        >
          {sedangSimpan ? "Menyimpan..." : "Simpan menu"}
        </button>
        <button
          type="button"
          onClick={onTutup}
          className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
