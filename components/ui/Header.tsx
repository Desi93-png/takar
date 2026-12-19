"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { LogoMark } from "@/components/ilustrasi/Logo";
import { TOKO } from "@/lib/data-contoh";
import { tanggalPanjang } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

type HeaderProps = {
  aktif?: "kasir" | "produk" | "laporan";
  namaToko?: string;
  namaPemilik?: string;
  keterangan?: string;
};

function ambilInisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
}

export function Header({
  aktif = "kasir",
  namaToko = TOKO,
  namaPemilik = "Pemilik",
  keterangan = "Pemilik",
}: HeaderProps) {
  const router = useRouter();
  const [sedangKeluar, setSedangKeluar] = useState(false);
  const inisial = ambilInisial(namaPemilik);

  async function handleKeluar() {
    setSedangKeluar(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/masuk");
    router.refresh();
  }

  return (
    <header className="flex flex-wrap items-center gap-x-2 gap-y-4 px-4 pt-5 pb-3 sm:gap-x-7 sm:px-8 sm:pt-6">
      <Link
        href="/kasir"
        className="order-1 flex items-center gap-2 text-hijau sm:gap-3"
      >
        <LogoMark className="size-10 sm:size-11" />
        <span className="flex flex-col leading-none">
          <span className="text-[22px] font-extrabold tracking-[1px] sm:text-[26px]">
            TAKAR
          </span>
          <span className="text-[13px] font-semibold text-abu">{namaToko}</span>
        </span>
      </Link>

      <p
        suppressHydrationWarning
        className="order-3 w-full text-lg font-semibold text-hijau sm:order-2 sm:w-auto"
      >
        {tanggalPanjang()}
      </p>

      <nav
        aria-label="Menu utama"
        className="order-4 flex w-full justify-center gap-1 rounded-full bg-white p-[5px] sm:order-3 sm:w-auto"
      >
        <Link
          href="/kasir"
          aria-current={aktif === "kasir" ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-full px-[22px] text-base font-semibold transition-colors duration-150 ${
            aktif === "kasir"
              ? "bg-hijau text-white"
              : "text-tinta hover:bg-krem"
          }`}
        >
          Kasir
        </Link>
        <Link
          href="/produk"
          aria-current={aktif === "produk" ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-full px-[22px] text-base font-semibold transition-colors duration-150 ${
            aktif === "produk"
              ? "bg-hijau text-white"
              : "text-tinta hover:bg-krem"
          }`}
        >
          Produk
        </Link>
        <Link
          href="/laporan"
          aria-current={aktif === "laporan" ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-full px-[22px] text-base font-semibold transition-colors duration-150 ${
            aktif === "laporan"
              ? "bg-hijau text-white"
              : "text-tinta hover:bg-krem"
          }`}
        >
          Laporan
        </Link>
      </nav>

      <span className="order-4 hidden flex-1 sm:block" />

      <div className="order-2 ml-auto flex min-w-0 max-w-[54%] items-center gap-1.5 rounded-full bg-white p-1 sm:order-5 sm:ml-0 sm:max-w-none sm:gap-2.5 sm:p-[5px]">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-mustard text-base font-bold text-tinta sm:size-11"
        >
          {inisial}
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-[13px] font-semibold sm:text-[15px]">
            {namaPemilik}
          </span>
          <span className="truncate text-[13px] text-abu">{keterangan}</span>
        </span>
        <button
          type="button"
          aria-label="Keluar"
          disabled={sedangKeluar}
          onClick={handleKeluar}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-krem transition-colors duration-150 hover:bg-krem-tua disabled:opacity-50 sm:size-11"
        >
          <LogOut className="size-5" strokeWidth={2} />
        </button>
      </div>
    </header>
  );
}
