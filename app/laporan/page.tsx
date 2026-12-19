import Link from "next/link";
import { redirect } from "next/navigation";
import { KategoriArt } from "@/components/ilustrasi/KategoriArt";
import { Header } from "@/components/ui/Header";
import { createClient } from "@/lib/supabase/server";
import { namaPemilikDariSupabase } from "@/lib/pengguna";
import { labaKotor } from "@/lib/hitung";
import { rupiah } from "@/lib/format";

type Rentang = "hari-ini" | "7-hari" | "30-hari";
type ItemTransaksi = {
  product_id: string | null;
  nama: string;
  harga: number;
  hpp: number;
  jumlah: number;
};
type TransaksiLaporan = {
  id: string;
  nomor: number;
  nama_pembeli: string | null;
  jenis: string;
  total: number;
  total_hpp: number;
  dibuat_pada: string;
  transaction_items: ItemTransaksi[] | null;
};
type TransaksiGrafik = {
  id: string;
  total: number;
  dibuat_pada: string;
};

const BATAS_HALAMAN = 500;
const MILIDETIK_PER_HARI = 24 * 60 * 60 * 1000;
const SELISIH_WIB_UTC = 7 * 60 * 60 * 1000;
const PILIHAN_RENTANG: { id: Rentang; label: string; hari: number }[] = [
  { id: "hari-ini", label: "Hari ini", hari: 1 },
  { id: "7-hari", label: "7 hari", hari: 7 },
  { id: "30-hari", label: "30 hari", hari: 30 },
];

function ambilRentang(value: string | string[] | undefined): Rentang {
  const pilihan = Array.isArray(value) ? value[0] : value;
  return PILIHAN_RENTANG.some((item) => item.id === pilihan)
    ? (pilihan as Rentang)
    : "7-hari";
}

function tanggalWib(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function batasRentangWib(date: Date, jumlahHari: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const tahun = Number(parts.find((part) => part.type === "year")?.value);
  const bulan = Number(parts.find((part) => part.type === "month")?.value);
  const hari = Number(parts.find((part) => part.type === "day")?.value);

  if (!tahun || !bulan || !hari) {
    throw new Error("Gagal menentukan rentang tanggal laporan.");
  }

  const tengahMalamUtc = Date.UTC(tahun, bulan - 1, hari);
  const mulai = new Date(
    tengahMalamUtc - SELISIH_WIB_UTC - (jumlahHari - 1) * MILIDETIK_PER_HARI,
  );
  const akhir = new Date(tengahMalamUtc - SELISIH_WIB_UTC + MILIDETIK_PER_HARI);

  return { mulai: mulai.toISOString(), akhir: akhir.toISOString() };
}

async function ambilTransaksi(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  mulai: string,
  akhir: string,
): Promise<TransaksiLaporan[]> {
  const semua: TransaksiLaporan[] = [];

  for (let offset = 0; ; offset += BATAS_HALAMAN) {
    const { data, error } = await supabase
      .from("transactions")
      .select(
        "id, nomor, nama_pembeli, jenis, total, total_hpp, dibuat_pada, transaction_items(product_id, nama, harga, hpp, jumlah)",
      )
      .eq("user_id", userId)
      .gte("dibuat_pada", mulai)
      .lt("dibuat_pada", akhir)
      .order("dibuat_pada", { ascending: false })
      .order("nomor", { ascending: false })
      .range(offset, offset + BATAS_HALAMAN - 1);

    if (error) {
      throw new Error("Gagal memuat data transaksi laporan.");
    }

    const halaman = (data ?? []) as TransaksiLaporan[];
    semua.push(...halaman);
    if (halaman.length < BATAS_HALAMAN) return semua;
  }
}

async function ambilTransaksiGrafik(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  mulai: string,
  akhir: string,
): Promise<TransaksiGrafik[]> {
  const semua: TransaksiGrafik[] = [];

  for (let offset = 0; ; offset += BATAS_HALAMAN) {
    const { data, error } = await supabase
      .from("transactions")
      .select("id, total, dibuat_pada")
      .eq("user_id", userId)
      .gte("dibuat_pada", mulai)
      .lt("dibuat_pada", akhir)
      .order("dibuat_pada", { ascending: false })
      .range(offset, offset + BATAS_HALAMAN - 1);

    if (error) {
      throw new Error("Gagal memuat data grafik laporan.");
    }

    const halaman = (data ?? []) as TransaksiGrafik[];
    semua.push(...halaman);
    if (halaman.length < BATAS_HALAMAN) return semua;
  }
}

function rupiahRingkas(nilai: number): string {
  return `Rp${new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(nilai)}`;
}

function waktuTransaksi(value: string): string {
  const date = new Date(value);
  const tanggal = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
  }).format(date);
  const waktu = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  return `${tanggal}, ${waktu}`;
}

export default async function HalamanLaporan({
  searchParams,
}: {
  searchParams: Promise<{ rentang?: string | string[] }>;
}) {
  const params = await searchParams;
  const rentang = ambilRentang(params.rentang);
  const pilihanRentang = PILIHAN_RENTANG.find((item) => item.id === rentang);
  if (!pilihanRentang) throw new Error("Rentang laporan tidak valid.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/masuk");

  const sekarang = new Date();
  const rentangAktif = batasRentangWib(sekarang, pilihanRentang.hari);
  const rentangGrafik = batasRentangWib(sekarang, 7);
  const [transaksi, transaksiGrafik] = await Promise.all([
    ambilTransaksi(supabase, user.id, rentangAktif.mulai, rentangAktif.akhir),
    rentang === "hari-ini"
      ? ambilTransaksiGrafik(supabase, user.id, rentangGrafik.mulai, rentangGrafik.akhir)
      : Promise.resolve(null),
  ]);
  const dataGrafik = transaksiGrafik ?? transaksi;

  const omzet = transaksi.reduce((jumlah, item) => jumlah + item.total, 0);
  const hppTerjual = transaksi.reduce((jumlah, item) => jumlah + item.total_hpp, 0);
  const laba = labaKotor(omzet, hppTerjual);

  const labaPerMenu = new Map<string, { nama: string; omzet: number; hpp: number }>();
  for (const transaksiItem of transaksi) {
    for (const item of transaksiItem.transaction_items ?? []) {
      const kunciMenu = item.product_id ?? `arsip:${item.nama}`;
      const ringkasan = labaPerMenu.get(kunciMenu) ?? {
        nama: item.nama,
        omzet: 0,
        hpp: 0,
      };
      ringkasan.omzet += item.harga * item.jumlah;
      ringkasan.hpp += item.hpp * item.jumlah;
      labaPerMenu.set(kunciMenu, ringkasan);
    }
  }

  const menuTerlaris = Array.from(labaPerMenu.values(), (ringkasan) => ({
    nama: ringkasan.nama,
    laba: labaKotor(ringkasan.omzet, ringkasan.hpp),
  })).sort((a, b) => b.laba - a.laba);
  const labaMaksimum = menuTerlaris.reduce(
    (maksimum, item) => Math.max(maksimum, item.laba),
    0,
  );

  const hariIni = tanggalWib(sekarang);
  const nilaiPerHari = new Map<string, number>();
  for (let mundur = 6; mundur >= 0; mundur -= 1) {
    const date = new Date(sekarang.getTime() - mundur * MILIDETIK_PER_HARI);
    const key = tanggalWib(date);
    nilaiPerHari.set(key, 0);
  }
  for (const transaksiItem of dataGrafik) {
    const key = tanggalWib(new Date(transaksiItem.dibuat_pada));
    if (nilaiPerHari.has(key)) {
      nilaiPerHari.set(key, (nilaiPerHari.get(key) ?? 0) + transaksiItem.total);
    }
  }
  const hariGrafik = Array.from(nilaiPerHari, ([tanggal, total]) => ({
    tanggal,
    total,
    hariIni: tanggal === hariIni,
    label: tanggal === hariIni
      ? "Hari ini"
      : new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          weekday: "short",
        })
          .format(new Date(`${tanggal}T12:00:00+07:00`))
          .replace(".", ""),
  }));
  const omzetMaksimum = hariGrafik.reduce(
    (maksimum, item) => Math.max(maksimum, item.total),
    0,
  );
  const transaksiTerakhir = transaksi.slice(0, 5);

  return (
    <div className="min-h-screen">
      <Header
        aktif="laporan"
        namaPemilik={namaPemilikDariSupabase(user)}
        keterangan={user.email ?? "Pemilik"}
      />
      <main className="px-4 pt-3 pb-8 sm:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-abu">Ringkasan penjualan</p>
            <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.5px] sm:text-[40px]">
              Laporan
            </h1>
          </div>
          <nav
            aria-label="Rentang laporan"
            className="flex max-w-full flex-wrap gap-1 rounded-full bg-white p-[5px]"
          >
            {PILIHAN_RENTANG.map((pilihan) => (
              <Link
                key={pilihan.id}
                href={`/laporan?rentang=${pilihan.id}`}
                aria-current={rentang === pilihan.id ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold transition-colors duration-150 sm:px-[22px] ${
                  rentang === pilihan.id
                    ? "bg-tinta text-white"
                    : "text-tinta hover:bg-krem"
                }`}
              >
                {pilihan.label}
              </Link>
            ))}
          </nav>
        </div>

        <section className="relative mb-6 overflow-hidden rounded-panel bg-hijau p-5 text-white sm:p-7">
          <KategoriArt
            jenis="semua"
            className="pointer-events-none absolute -top-20 -right-20 size-60 text-hijau-motif"
          />
          <div className="relative">
            <p className="mb-5 text-base font-semibold text-mint">
              Ringkasan {pilihanRentang.label.toLowerCase()}
            </p>
            <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)_56px_minmax(0,1.15fr)]">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-mint">Omzet</p>
                <p className="mt-1 break-words text-[26px] font-extrabold tabular-nums sm:text-[32px]">
                  {rupiah(omzet)}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="grid size-14 place-items-center rounded-full bg-hijau-tua text-2xl font-bold"
              >
                −
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-mint">HPP terjual</p>
                <p className="mt-1 break-words text-[26px] font-extrabold tabular-nums sm:text-[32px]">
                  {rupiah(hppTerjual)}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="grid size-14 place-items-center rounded-full bg-hijau-tua text-2xl font-bold"
              >
                =
              </span>
              <div className="rounded-[24px] bg-mustard p-5 text-tinta">
                <p className="text-sm font-semibold">Laba kotor</p>
                <p className="mt-1 break-words text-[32px] font-extrabold leading-tight tabular-nums sm:text-[40px]">
                  {rupiah(laba)}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mb-6 grid items-start gap-6 lg:grid-cols-2">
          <section className="rounded-panel bg-white p-5 sm:p-7">
            <div className="mb-5">
              <h2 className="text-[22px] font-bold">Omzet 7 hari</h2>
              <p className="mt-1 text-sm text-abu">Perbandingan omzet harian</p>
            </div>
            <div
              aria-label="Grafik batang omzet 7 hari terakhir"
              className="flex h-[250px] items-end gap-2 sm:gap-3"
            >
              {hariGrafik.map((item) => {
                const tinggi = omzetMaksimum > 0 ? (item.total / omzetMaksimum) * 200 : 0;
                return (
                  <div
                    key={item.tanggal}
                    className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
                  >
                    {item.hariIni ? (
                      <span
                        title={rupiah(item.total)}
                        className="max-w-full truncate rounded-full bg-mustard px-2 py-1 text-[13px] font-semibold text-tinta"
                      >
                        {rupiahRingkas(item.total)}
                      </span>
                    ) : (
                      <span
                        title={rupiah(item.total)}
                        className="max-w-full truncate text-[13px] font-bold text-abu"
                      >
                        {rupiahRingkas(item.total)}
                      </span>
                    )}
                    <div
                      aria-hidden="true"
                      className={`w-full max-w-[52px] rounded-2xl ${
                        item.hariIni ? "bg-hijau" : "bg-hijau-pudar"
                      }`}
                      style={{ height: `${tinggi}px` }}
                    />
                    <span
                      className={`text-center text-[13px] ${
                        item.hariIni ? "font-bold text-tinta" : "text-abu"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-panel bg-white p-5 sm:p-7">
            <div className="mb-5">
              <h2 className="text-[22px] font-bold">Laba per menu</h2>
              <p className="mt-1 text-sm text-abu">Diurutkan dari laba tertinggi</p>
            </div>
            {menuTerlaris.length === 0 ? (
              <p className="rounded-[22px] bg-baris p-5 text-sm text-abu">
                Belum ada item terjual pada rentang ini.
              </p>
            ) : (
              <ol className="flex flex-col gap-4">
                {menuTerlaris.map((item, index) => {
                  const lebar = labaMaksimum > 0
                    ? Math.max(0, item.laba) / labaMaksimum * 100
                    : 0;
                  return (
                    <li key={item.nama} className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <span className="min-w-0 font-semibold">{item.nama}</span>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold tabular-nums ${
                            item.laba < 0
                              ? "bg-salmon text-merah"
                              : "bg-hijau-muda text-hijau"
                          }`}
                        >
                          {rupiah(item.laba)}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`Proporsi laba ${item.nama}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(lebar)}
                        className="h-2.5 overflow-hidden rounded-full bg-krem-tua"
                      >
                        <div
                          className={`h-full rounded-full ${
                            index === 0 ? "bg-hijau" : "bg-hijau-pudar"
                          }`}
                          style={{ width: `${lebar}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <section className="rounded-panel bg-white p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="text-[22px] font-bold">5 transaksi terakhir</h2>
            <p className="mt-1 text-sm text-abu">
              Dalam rentang {pilihanRentang.label.toLowerCase()}
            </p>
          </div>
          {transaksiTerakhir.length === 0 ? (
            <p className="rounded-[22px] bg-baris p-5 text-sm text-abu">
              Belum ada transaksi pada rentang ini.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-[30px] bg-white p-2.5">
              <table className="w-full min-w-[860px] border-separate border-spacing-y-1.5 text-base">
                <thead>
                  <tr className="text-left text-sm text-abu">
                    <th scope="col" className="px-4 py-2 font-semibold">Transaksi</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Waktu</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Pembeli</th>
                    <th scope="col" className="px-4 py-2 text-right font-semibold">Omzet</th>
                    <th scope="col" className="px-4 py-2 text-right font-semibold">Laba kotor</th>
                  </tr>
                </thead>
                <tbody>
                  {transaksiTerakhir.map((item, index) => {
                    const labaTransaksi = labaKotor(item.total, item.total_hpp);
                    return (
                      <tr
                        key={item.id}
                        className={index % 2 === 0 ? "bg-baris" : "bg-white"}
                      >
                        <th
                          scope="row"
                          className="rounded-l-baris py-2 pr-4 pl-2 text-left font-bold"
                        >
                          #{item.nomor}
                        </th>
                        <td className="px-4 py-2 text-tinta-2">
                          {waktuTransaksi(item.dibuat_pada)}
                        </td>
                        <td className="px-4 py-2">
                          <span>{item.nama_pembeli || "Pelanggan"}</span>
                          <span className="mt-0.5 block text-sm text-abu">{item.jenis}</span>
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {rupiah(item.total)}
                        </td>
                        <td className="rounded-r-baris px-4 py-2 text-right">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-[13px] font-semibold tabular-nums ${
                              labaTransaksi < 0
                                ? "bg-salmon text-merah"
                                : "bg-hijau-muda text-hijau"
                            }`}
                          >
                            {rupiah(labaTransaksi)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
