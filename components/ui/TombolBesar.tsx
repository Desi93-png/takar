import { ArrowRight, ChevronsRight } from "lucide-react";

type TombolBesarProps = {
  label: string;
  nominal?: string;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
};

export function TombolBesar({
  label,
  nominal,
  disabled = false,
  type = "button",
  onClick,
}: TombolBesarProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-16 w-full items-center gap-3.5 rounded-full bg-hijau py-2 pr-5 pl-2 text-white transition-colors duration-150 hover:bg-hijau-tua disabled:bg-nonaktif"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-hijau">
        <ArrowRight className="size-[22px]" strokeWidth={2.25} />
      </span>
      <span className="flex-1 text-center text-[17px] font-bold">
        {label}
        {nominal !== undefined && (
          <>
            {" "}
            <span className="tabular-nums">{nominal}</span>
          </>
        )}
      </span>
      <ChevronsRight aria-hidden className="size-6 opacity-60" />
    </button>
  );
}
