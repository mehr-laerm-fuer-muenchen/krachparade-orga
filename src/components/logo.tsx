import Image from "next/image";
import { Suspense } from "react";
import { getBranding } from "@/db/branding";

/**
 * Logo in the header. Self-hosted apps replace the file
 * public/mlfm-logo.png (spec 042).
 */
export function Logo() {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
      <Suspense fallback={<LogoImage alt="Logo" />}>
        <NamedLogo />
      </Suspense>
    </span>
  );
}

async function NamedLogo() {
  return <LogoImage alt={(await getBranding()).orgName} />;
}

function LogoImage({ alt }: { alt: string }) {
  return <Image src="/mlfm-logo.png" alt={alt} width={44} height={44} priority className="size-11 object-cover" />;
}
