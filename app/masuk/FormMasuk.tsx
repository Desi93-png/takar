"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { TombolBesar } from "@/components/ui/TombolBesar";
import { createClient } from "@/lib/supabase/client";

export function FormMasuk() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [tampilkanKataSandi, setTampilkanKataSandi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sedangMasuk, setSedangMasuk] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSedangMasuk(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: kataSandi,
    });

    if (authError) {
      setError("Email atau kata sandi salah.");
      setSedangMasuk(false);
      return;
    }

    router.push("/kasir");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-[420px] flex-col gap-3 sm:gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[26px] font-extrabold leading-tight tracking-[-0.5px] sm:text-[32px] md:text-[40px]">
          Masuk ke tokomu
        </h2>
        <p className="text-base text-tinta-2">
          Pakai email dan kata sandi yang sudah didaftarkan.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:gap-4">
        <div className="flex flex-col gap-1 sm:gap-2">
          <label htmlFor="email" className="text-[15px] font-semibold">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className={`h-11 rounded-full border-[1.5px] bg-white px-5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard sm:h-[52px] ${
              error ? "border-merah" : "border-hijau"
            }`}
          />
        </div>

        <div className="flex flex-col gap-1 sm:gap-2">
          <label htmlFor="kata-sandi" className="text-[15px] font-semibold">
            Kata sandi
          </label>
          <div className="relative">
            <input
              id="kata-sandi"
              type={tampilkanKataSandi ? "text" : "password"}
              required
              autoComplete="current-password"
              value={kataSandi}
              onChange={(e) => setKataSandi(e.target.value)}
              placeholder="Masukkan kata sandi"
              className={`h-11 w-full rounded-full border-[1.5px] bg-white px-5 pr-14 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-mustard sm:h-[52px] ${
                error ? "border-merah" : "border-hijau"
              }`}
            />
            <button
              type="button"
              aria-label={tampilkanKataSandi ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={tampilkanKataSandi}
              onClick={() => setTampilkanKataSandi((sebelumnya) => !sebelumnya)}
              className="absolute inset-y-0 right-2 grid size-10 place-items-center self-center rounded-full text-abu transition-colors hover:bg-krem focus-visible:outline-offset-2"
            >
              {tampilkanKataSandi ? (
                <EyeOff aria-hidden className="size-5" />
              ) : (
                <Eye aria-hidden className="size-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-merah">
          {error}
        </p>
      )}

      <TombolBesar
        type="submit"
        label={sedangMasuk ? "Memproses..." : "Masuk"}
        disabled={sedangMasuk}
      />
    </form>
  );
}
