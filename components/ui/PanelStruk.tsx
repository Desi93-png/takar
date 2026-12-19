import { Minus, Plus, X } from "lucide-react";
import { MenuArt, type JenisMenu } from "@/components/ilustrasi/MenuArt";
import { TombolBesar } from "@/components/ui/TombolBesar";
import { rupiah } from "@/lib/format";
import { kembalian, perkiraanLaba, pilihanUang, totalStruk } from "@/lib/hitung";

export type JenisPesanan = "Makan di sini" | "Bawa pulang";

export type ItemPesanan = {
  productId: string;
  nama: string;
  harga: number;
  hpp: number | null;
  stok: number;
  ilustrasi: JenisMenu;
  jumlah: number;
};

type PanelStrukProps = {
  nomorTransaksi: number;
  items: ItemPesanan[];
  jenisPesanan: JenisPesanan;
  onUbahJenisPesanan: (jenis: JenisPesanan) => void;
  namaPembeli: string;
  onUbahNamaPembeli: (nama: string) => void;
  onTambahItem: (nama: string) => void;
  onKurangiItem: (nama: string) => void;
  uangDipilih: number | null;
  onPilihUang: (nominal: number) => void;
  nominalLain: string;
  onUbahNominalLain: (nilai: string) => void;
  pesanTersimpan: string | null;
  errorTransaksi: string | null;
  sedangMenyimpan: boolean;
  onSimpanTransaksi: () => void;
  onClose: () => void;
};

export function PanelStruk({
  nomorTransaksi,
  items,
  jenisPesanan,
  onUbahJenisPesanan,
  namaPembeli,
  onUbahNamaPembeli,
  onTambahItem,
  onKurangiItem,
  uangDipilih,
  onPilihUang,
  nominalLain,
  onUbahNominalLain,
  pesanTersimpan,
  errorTransaksi,
  sedangMenyimpan,
  onSimpanTransaksi,
  onClose,
}: PanelStrukProps) {
  const nomorTeks = `#${String(nomorTransaksi).padStart(3, "0")}`;
  const totalItem = items.reduce((s, item) => s + item.jumlah, 0);
  const total = totalStruk(items);
  const laba = perkiraanLaba(items);
  const opsiUang = pilihanUang(total);

  const sudahIsiUang = nominalLain.trim() !== "" || uangDipilih !== null;
  const uangDiterima =
    nominalLain.trim() !== "" ? Number(nominalLain) : (uangDipilih ?? 0);
  const nilaiKembalian =
    items.length > 0 && sudahIsiUang ? kembalian(uangDiterima, total) : null;
  const uangKurang =
    items.length > 0 && sudahIsiUang && nilaiKembalian === null;
  const bisaSimpan = items.length > 0 && sudahIsiUang && !uangKurang;

  return (
    <aside
      aria-label="Struk transaksi"
      className="flex min-w-0 w-full flex-col gap-[18px] rounded-panel p-4 sm:p-[22px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0 sm:flex-row sm:items-baseline sm:gap-2.5">
          <h2
            id="judul-struk-transaksi"
            className="text-[19px] font-bold leading-tight sm:text-[22px]"
          >
            Struk transaksi
          </h2>
          <span className="shrink-0 text-base font-bold text-abu tabular-nums">
            {nomorTeks}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[14px] font-bold sm:px-3 sm:text-[15px] ${
              totalItem > 0 ? "bg-hijau-muda text-hijau" : "bg-krem-tua text-abu"
            }`}
          >
            {totalItem} item
          </span>
          <button
            type="button"
            aria-label="Tutup struk transaksi"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-full text-tinta-2 transition-colors duration-150 hover:bg-krem"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </div>

      <div
        role="group"
        aria-label="Jenis pesanan"
        className="flex rounded-full border-[1.5px] border-hijau p-1"
      >
        {(["Makan di sini", "Bawa pulang"] as const).map((opsi) => {
          const aktif = jenisPesanan === opsi;
          return (
            <button
              key={opsi}
              type="button"
              disabled={sedangMenyimpan}
              aria-pressed={aktif}
              onClick={() => onUbahJenisPesanan(opsi)}
              className={`min-h-[46px] flex-1 rounded-full text-[15px] font-semibold transition-colors duration-150 ${
                aktif ? "bg-hijau text-white" : "text-tinta-2"
              }`}
            >
              {opsi}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="nama-pembeli" className="text-[15px] font-semibold">
          Nama pembeli (opsional)
        </label>
        <input
          id="nama-pembeli"
          type="text"
          disabled={sedangMenyimpan}
          value={namaPembeli}
          onChange={(e) => onUbahNamaPembeli(e.target.value)}
          placeholder="Contoh: Pak Budi"
          className="h-[52px] rounded-full border-[1.5px] border-hijau bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
        />
      </div>

      <div className="flex min-h-[120px] min-w-0 flex-col gap-2.5 rounded-[24px] border-[1.5px] border-hijau p-2.5">
        {items.length > 0 ? (
          items.map((item) => {
            const subtotal = totalStruk([item]);
            return (
              <div
                key={item.productId}
                className="grid min-w-0 grid-cols-[56px_minmax(0,1fr)] items-center gap-2 rounded-[18px] bg-baris p-2 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-3"
              >
                <div className="grid size-14 shrink-0 place-items-center rounded-thumb bg-krem-tua sm:size-[72px]">
                  <MenuArt jenis={item.ilustrasi} className="size-12 sm:size-[60px]" />
                </div>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="break-words text-[15px] font-bold sm:text-base">
                      {item.nama}
                    </span>
                    <span className="text-sm text-abu tabular-nums">
                      {rupiah(item.harga)} × {item.jumlah}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="whitespace-nowrap text-sm font-bold tabular-nums sm:text-base">
                      {rupiah(subtotal)}
                    </span>
                    <div className="flex items-center gap-0.5 rounded-full border border-[#D6DDD2] bg-white p-0.5">
                      <button
                        type="button"
                        aria-label={`Kurangi ${item.nama}`}
                        disabled={sedangMenyimpan}
                        onClick={() => onKurangiItem(item.productId)}
                        className="grid size-10 place-items-center rounded-full transition-colors duration-150 hover:bg-krem"
                      >
                        <Minus className="size-[18px]" strokeWidth={2.25} />
                      </button>
                      <span className="min-w-[18px] text-center font-bold tabular-nums">
                        {item.jumlah}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tambah ${item.nama}`}
                        disabled={sedangMenyimpan || item.jumlah >= item.stok}
                        onClick={() => onTambahItem(item.productId)}
                        className="grid size-10 place-items-center rounded-full transition-colors duration-150 hover:bg-krem disabled:text-nonaktif"
                      >
                        <Plus className="size-[18px]" strokeWidth={2.25} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : pesanTersimpan ? (
          <p
            role="status"
            aria-live="polite"
            className="m-auto rounded-full bg-hijau-muda px-4 py-2 text-center text-[15px] font-bold text-hijau"
          >
            {pesanTersimpan}
          </p>
        ) : (
          <p className="m-auto px-3 text-center text-sm text-abu">
            Tekan tombol + di menu untuk menambahkan pesanan.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {opsiUang.length > 0 && (
          <div role="group" aria-label="Pilihan uang diterima" className="flex gap-2">
            {opsiUang.map((nominal, index) => {
              const aktif = nominalLain.trim() === "" && uangDipilih === nominal;
              return (
                <button
                  key={nominal}
                  type="button"
                  disabled={sedangMenyimpan}
                  aria-pressed={aktif}
                  onClick={() => onPilihUang(nominal)}
                  className={`min-h-11 flex-1 rounded-full border-[1.5px] px-2 text-sm font-semibold tabular-nums transition-colors duration-150 ${
                    aktif
                      ? "border-tinta bg-tinta text-white"
                      : "border-garis bg-white text-tinta hover:bg-krem"
                  }`}
                >
                  {index === 0 ? "Uang pas" : rupiah(nominal)}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="nominal-lain" className="text-[15px] font-semibold">
            Nominal lain
          </label>
          <input
            id="nominal-lain"
            type="text"
            disabled={sedangMenyimpan}
            inputMode="numeric"
            value={nominalLain}
            onChange={(e) => onUbahNominalLain(e.target.value.replace(/\D/g, ""))}
            placeholder="Tanpa titik, misalnya 50000"
            className="h-[52px] rounded-full border-[1.5px] border-hijau bg-white px-5 text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-mustard"
          />
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <div className="flex justify-between text-base">
            <span>Total</span>
            <span className="font-bold tabular-nums">{rupiah(total)}</span>
          </div>
          <div className="flex justify-between text-base">
            <span>Kembalian</span>
            {uangKurang ? (
              <span className="font-bold text-merah">Uang kurang</span>
            ) : nilaiKembalian !== null ? (
              <span className="font-bold tabular-nums">{rupiah(nilaiKembalian)}</span>
            ) : (
              <span className="font-bold text-abu">-</span>
            )}
          </div>
          <div className="flex justify-between border-t-[1.5px] border-dashed border-garis pt-2.5 text-base text-hijau">
            <span>Perkiraan laba</span>
            <span className="font-bold tabular-nums">{rupiah(laba)}</span>
          </div>
        </div>
      </div>

      {errorTransaksi && (
        <p role="alert" className="text-sm font-semibold text-merah">
          {errorTransaksi}
        </p>
      )}

      <TombolBesar
        label={sedangMenyimpan ? "Menyimpan" : "Simpan transaksi"}
        nominal={!sedangMenyimpan && total > 0 ? rupiah(total) : undefined}
        disabled={!bisaSimpan || sedangMenyimpan}
        onClick={onSimpanTransaksi}
      />
    </aside>
  );
}
