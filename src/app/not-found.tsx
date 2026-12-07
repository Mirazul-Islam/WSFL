import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="hex-bg grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Image src="/brand/wise-sfl-crest.svg" alt="" width={120} height={120} className="mx-auto" />
        <h1 className="display mt-6 text-7xl">Offside</h1>
        <p className="mt-2 text-muted">That page doesn&apos;t exist.</p>
        <Link href="/" className="btn-gold mt-6">Back to Wise SFL</Link>
      </div>
    </div>
  );
}
