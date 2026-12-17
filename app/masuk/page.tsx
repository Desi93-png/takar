import { BarChart3 } from "lucide-react";
import { KategoriArt } from "@/components/ilustrasi/KategoriArt";
import { Logo } from "@/components/ilustrasi/Logo";
import { FormMasuk } from "@/app/masuk/FormMasuk";
import { TOKO } from "@/lib/data-contoh";
import { rupiah } from "@/lib/format";

export default function HalamanMasuk() {
  return (
    <main className="min-h-screen p-6">
      <div className="flex min-h-[calc(100vh-3rem)] flex-wrap gap-6">
        <section className="relative flex flex-1 basis-[480px] flex-col justify-between gap-8 overflow-hidden rounded-panel bg-hijau p-7 text-white">
          <KategoriArt
            jenis="kopi"
            className="pointer-events-none absolute -right-12 -bottom-16 size-72 text-hijau-motif"
          />

          <div className="relative">
            <Logo subjudul={TOKO} terang />
          </div>

          <div className="relative flex flex-col gap-4">
            <h1 className="text-[44px] font-extrabold leading-none tracking-[-1.5px] md:text-[64px]">
              Jualan ramai,
              <br />
              untung jelas.
            </h1>
            <p className="max-w-[420px] text-base text-mint">
              Kasir, hitung HPP, dan laporan laba untuk warung kopi dan usaha makanan kecil.
            </p>
          </div>

          <div className="relative max-w-[340px] -rotate-2 rounded-[24px] bg-white p-5 text-tinta">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-abu">
                Contoh laba hari ini
              </span>
              <span className="grid size-11 place-items-center rounded-full bg-hijau-muda text-hijau">
                <BarChart3 className="size-5" strokeWidth={2} />
              </span>
            </div>
            <p className="mt-2 text-[26px] font-extrabold text-hijau tabular-nums">
              {rupiah(35000)}
            </p>
            <p className="mt-1 text-sm text-abu">
              Dari 4 item terjual, modal dan untung langsung terhitung.
            </p>
          </div>
        </section>

        <section className="flex flex-1 basis-[480px] items-center justify-center rounded-panel bg-white p-7">
          <FormMasuk />
        </section>
      </div>
    </main>
  );
}
