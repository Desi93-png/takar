"use client";

import { useEffect } from "react";

export default function ErrorKasir({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-start justify-center bg-krem px-4 pt-12 sm:px-8">
      <div
        role="alert"
        className="flex w-full max-w-[560px] flex-col items-start gap-4 rounded-panel bg-white p-7"
      >
        <h1 className="text-[22px] font-bold">Kasir gagal dimuat.</h1>
        <p className="text-base text-tinta-2">
          Periksa koneksi lalu coba muat data kasir lagi.
        </p>
        <button
          type="button"
          onClick={retry}
          className="flex min-h-11 items-center rounded-full bg-hijau px-[22px] text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-hijau-tua"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}
