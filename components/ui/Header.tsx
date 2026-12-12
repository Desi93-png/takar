import Link from "next/link";
import { LogoMark } from "@/components/ilustrasi/Logo";
import { PEMILIK, TOKO } from "@/lib/data-contoh";
import { tanggalPanjang } from "@/lib/format";

type HeaderProps = {
  aktif?: "kasir";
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
  namaPemilik = PEMILIK,
  keterangan = "Pemilik",
}: HeaderProps) {
  const inisial = ambilInisial(namaPemilik);

  return (
    <header className="flex flex-wrap items-center gap-x-7 gap-y-4 px-8 pt-6 pb-3">
      <Link href="/kasir" className="flex items-center gap-3 text-hijau">
        <LogoMark className="size-11" />
        <span className="flex flex-col leading-none">
          <span className="text-[26px] font-extrabold tracking-[1px]">TAKAR</span>
          <span className="text-[13px] font-semibold text-abu">{namaToko}</span>
        </span>
      </Link>

      <p suppressHydrationWarning className="text-lg font-semibold text-hijau">
        {tanggalPanjang()}
      </p>

      <nav aria-label="Menu utama" className="flex gap-1 rounded-full bg-white p-[5px]">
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
      </nav>

      <span className="flex-1" />

      <div className="flex items-center gap-2.5 rounded-full bg-white p-[5px] pr-4">
        <span
          aria-hidden
          className="grid size-11 place-items-center rounded-full bg-mustard text-base font-bold text-tinta"
        >
          {inisial}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-[15px] font-semibold">{namaPemilik}</span>
          <span className="text-[13px] text-abu">{keterangan}</span>
        </span>
      </div>
    </header>
  );
}
