import Image from "next/image";
import Link from "next/link";

export function Logo({ href = "/", sub }: { href?: string; sub?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5">
      <Image src="/brand/wise-sfl-crest.svg" alt="Wise SFL" width={38} height={38} priority className="transition group-hover:-rotate-3" />
      <span className="leading-none">
        <span className="display block text-[22px] tracking-wider">
          Wise <span className="text-gold">SFL</span>
        </span>
        <span className="block text-[9.5px] font-semibold uppercase tracking-[0.22em] text-muted">{sub ?? "Street Football League"}</span>
      </span>
    </Link>
  );
}
