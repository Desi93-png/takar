import { Plus } from "lucide-react";

type TombolSedangProps = {
  label: string;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
};

export function TombolSedang({
  label,
  disabled = false,
  type = "button",
  onClick,
}: TombolSedangProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-14 items-center gap-3 rounded-full bg-hijau py-1.5 pr-[22px] pl-1.5 text-base font-bold text-white transition-colors duration-150 hover:bg-hijau-tua disabled:bg-nonaktif"
    >
      <span className="grid size-11 place-items-center rounded-full bg-white text-hijau">
        <Plus className="size-5" strokeWidth={2.25} />
      </span>
      {label}
    </button>
  );
}
