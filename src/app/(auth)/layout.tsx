import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="hex-bg relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl" />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mx-auto mb-8 block w-fit">
          <Image src="/brand/wise-sfl-crest.svg" alt="Wise SFL" width={96} height={96} priority />
        </Link>
        {children}
      </div>
    </div>
  );
}
