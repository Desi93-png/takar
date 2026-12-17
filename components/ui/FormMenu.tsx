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
  sedangHapus?: boolean;
  errorServer?: string | null;
  onTutup: () => void;
  onSimpan: (data: DataFormMenu) => void;
  onHapus?: () => void;
};

type ErrorForm = Partial<Record<"nama" | "kategori" | "harga" | "hpp" | "stok", string>>;

const BATAS_INTEGER_DATABASE = 2_147_483_647;

export function FormMenu({
  mode,
  awal,
  saranKategori,
  sedangSimpan = false,
  sedangHapus = false,
  errorServer = null,
  onTutup,
  onSimpan,
  onHapus,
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
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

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
    if (!angkaValid(hargaTrim)) {
      err.harga = "Harga jual wajib angka bulat dalam batas yang didukung.";
    }
    if (hppTrim !== "" && !angkaValid(hppTrim)) {
      err.hpp = "HPP harus berupa angka bulat dalam batas yang didukung.";
    }
    if (!angkaValid(stokTrim)) {
      err.stok = "Stok wajib angka bulat dalam batas yang didukung.";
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

  function angkaValid(nilai: string): boolean {
    if (!/^\d+$/.test(nilai)) return false;
    const angka = Number(nilai);
    return Number.isSafeInteger(angka) && angka <= BATAS_INTEGER_DATABASE;
  }

  function hapusError(field: keyof ErrorForm) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const berikutnya = { ...prev };
      delete berikutnya[field];
      return berikutnya;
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
            required
            aria-invalid={Boolean(errors.nama)}
            aria-describedby={errors.nama ? "menu-nama-error" : undefined}
            value={nama}
            onChange={(e) => {
              setNama(e.target.value);
              hapusError("nama");
            }}
            placeholder="Contoh: Es Kopi Susu"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.nama ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.nama && (
            <span id="menu-nama-error" className="text-sm text-merah">
              {errors.nama}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-kategori" className="text-[15px] font-semibold">
            Kategori
          </label>
          <input
            id="menu-kategori"
            type="text"
            required
            list="daftar-kategori"
            aria-invalid={Boolean(errors.kategori)}
            aria-describedby={errors.kategori ? "menu-kategori-error" : undefined}
            value={kategori}
            onChange={(e) => {
              setKategori(e.target.value);
              hapusError("kategori");
            }}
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
            <span id="menu-kategori-error" className="text-sm text-merah">
              {errors.kategori}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-harga" className="text-[15px] font-semibold">
            Harga jual
          </label>
          <input
            id="menu-harga"
            type="text"
            required
            inputMode="numeric"
            aria-invalid={Boolean(errors.harga)}
            aria-describedby={
              errors.harga ? "menu-harga-error" : "menu-harga-bantuan"
            }
            value={harga}
            onChange={(e) => {
              setHarga(e.target.value.replace(/\D/g, ""));
              hapusError("harga");
            }}
            placeholder="20000"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.harga ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.harga ? (
            <span id="menu-harga-error" className="text-sm text-merah">
              {errors.harga}
            </span>
          ) : (
            <span id="menu-harga-bantuan" className="text-sm text-abu">
              Tanpa titik, misalnya 20000
            </span>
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
            aria-invalid={Boolean(errors.hpp)}
            aria-describedby={errors.hpp ? "menu-hpp-error" : "menu-hpp-bantuan"}
            value={hpp}
            onChange={(e) => {
              setHpp(e.target.value.replace(/\D/g, ""));
              hapusError("hpp");
            }}
            placeholder="10000"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.hpp ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.hpp ? (
            <span id="menu-hpp-error" className="text-sm text-merah">
              {errors.hpp}
            </span>
          ) : (
            <span id="menu-hpp-bantuan" className="text-sm text-abu">
              Tanpa titik, misalnya 10000
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="menu-stok" className="text-[15px] font-semibold">
            Stok
          </label>
          <input
            id="menu-stok"
            type="text"
            required
            inputMode="numeric"
            aria-invalid={Boolean(errors.stok)}
            aria-describedby={errors.stok ? "menu-stok-error" : undefined}
            value={stok}
            onChange={(e) => {
              setStok(e.target.value.replace(/\D/g, ""));
              hapusError("stok");
            }}
            placeholder="20"
            className={`h-[52px] rounded-full border-[1.5px] bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard ${
              errors.stok ? "border-merah" : "border-hijau"
            }`}
          />
          {errors.stok && (
            <span id="menu-stok-error" className="text-sm text-merah">
              {errors.stok}
            </span>
          )}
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={sedangSimpan || sedangHapus}
            className="flex min-h-14 items-center rounded-full bg-hijau px-7 text-base font-bold text-white transition-colors duration-150 hover:bg-hijau-tua disabled:bg-nonaktif"
          >
            {sedangSimpan ? "Menyimpan..." : "Simpan menu"}
          </button>
          <button
            type="button"
            onClick={onTutup}
            disabled={sedangSimpan || sedangHapus}
            className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda disabled:border-nonaktif disabled:text-nonaktif"
          >
            Batal
          </button>
        </div>

        {mode === "ubah" && onHapus && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            {konfirmasiHapus ? (
              <>
                <span className="text-[15px] font-semibold text-merah">
                  Hapus menu ini?
                </span>
                <button
                  type="button"
                  disabled={sedangSimpan || sedangHapus}
                  onClick={onHapus}
                  className="flex min-h-11 items-center rounded-full bg-merah-terang px-[18px] text-[15px] font-semibold text-white transition-colors duration-150 disabled:bg-nonaktif"
                >
                  {sedangHapus ? "Menghapus..." : "Ya, hapus menu ini"}
                </button>
                <button
                  type="button"
                  disabled={sedangHapus}
                  onClick={() => setKonfirmasiHapus(false)}
                  className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda disabled:border-nonaktif disabled:text-nonaktif"
                >
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={sedangSimpan || sedangHapus}
                onClick={() => setKonfirmasiHapus(true)}
                className="flex min-h-11 items-center rounded-full border-[1.5px] border-hijau px-[18px] text-[15px] font-semibold text-hijau transition-colors duration-150 hover:bg-hijau-muda disabled:border-nonaktif disabled:text-nonaktif"
              >
                Hapus menu
              </button>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
