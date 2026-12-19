import { Minus, Plus } from "lucide-react";
import { MenuArt, type JenisMenu } from "@/components/ilustrasi/MenuArt";
import { rupiah } from "@/lib/format";
import { stokSedikit } from "@/lib/hitung";

export type DataMenuKartu = {
  nama: string;
  harga: number;
  stok: number;
  ilustrasi: JenisMenu;
};

type KartuMenuProps = {
  menu: DataMenuKartu;
  jumlah?: number;
  disabled?: boolean;
  onTambah?: () => void;
  onKurangi: () => void;
};

export function KartuMenu({
  menu,
  jumlah = 0,
  disabled = false,
  onTambah,
  onKurangi,
}: KartuMenuProps) {
  const habis = menu.stok <= 0;
  const nonaktif = disabled || habis || jumlah >= menu.stok;

  return (
    <div
      className={`relative flex flex-col gap-2.5 rounded-kartu border-[1.5px] border-hijau p-4 pl-[18px] ${
        jumlah > 0 ? "bg-[#F6FAF3]" : "bg-white"
      }`}
    >
      <div className="flex h-28 items-center justify-center">
        <MenuArt jenis={menu.ilustrasi} className="size-[104px]" />
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[17px] font-bold leading-tight">{menu.nama}</span>
          <span className="text-base text-tinta-2 tabular-nums">{rupiah(menu.harga)}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {jumlah > 0 && (
            <button
              type="button"
              aria-label={`Kurangi ${menu.nama}`}
              disabled={disabled}
              onClick={onKurangi}
              className="grid size-[52px] place-items-center rounded-full border-[1.5px] border-hijau bg-white text-hijau transition-colors duration-150 hover:bg-hijau-muda disabled:border-nonaktif disabled:text-nonaktif"
            >
              <Minus className="size-[22px]" strokeWidth={2.25} />
            </button>
          )}
          <button
            type="button"
            aria-label={`Tambah ${menu.nama}`}
            disabled={nonaktif}
            onClick={onTambah}
            className={`grid h-[52px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors duration-150 ${
              habis ? "px-3.5 text-[13px] font-semibold" : "w-[52px]"
            } ${
              nonaktif
                ? "border-nonaktif bg-nonaktif text-white"
                : jumlah > 0
                  ? "border-hijau bg-hijau text-white hover:bg-hijau-tua"
                  : "border-hijau bg-white text-hijau hover:bg-hijau-muda"
            }`}
          >
            {habis ? "Habis" : <Plus className="size-[22px]" strokeWidth={2.25} />}
          </button>
        </div>
      </div>
      {jumlah > 0 && (
        <span
          aria-hidden
          className="absolute top-3.5 right-3.5 grid h-8 min-w-8 place-items-center rounded-full bg-hijau-muda px-2 text-[15px] font-bold text-hijau"
        >
          {jumlah}
        </span>
      )}
      {stokSedikit(menu.stok) && (
        <span className="absolute top-3.5 left-3.5 rounded-full bg-salmon px-2.5 py-1 text-[13px] font-semibold text-merah">
          Sisa {menu.stok}
        </span>
      )}
    </div>
  );
}
