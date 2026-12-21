import Image from "next/image";

import { cn } from "@/lib/utils";

const SIZES = {
  sm: { tile: "size-9 rounded-lg p-1", w: 22, h: 28 },
  md: { tile: "size-11 rounded-xl p-1.5", w: 25, h: 32 },
  lg: { tile: "size-16 rounded-2xl p-2", w: 37, h: 48 },
} as const;

/**
 * Logo da Hype num quadro claro. O logo é escuro sobre fundo transparente,
 * então no tema escuro ele precisa do quadro para continuar legível.
 */
export function BrandLogo({
  size = "md",
  alt = "",
  priority,
  className,
}: {
  size?: keyof typeof SIZES;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const s = SIZES[size];
  return (
    <span className={cn("grid shrink-0 place-items-center bg-white shadow-card", s.tile, className)}>
      <Image src="/logo-hype.png" alt={alt} width={s.w} height={s.h} className="h-full w-auto" priority={priority} />
    </span>
  );
}
