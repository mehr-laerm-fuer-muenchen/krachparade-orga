import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentEdition } from "@/db/editions";

/**
 * Name of the current edition (spec 041), set by admins in the settings. While
 * it loads there is only an empty space, so no other name flashes up.
 */
export function EditionName() {
  return (
    <Suspense
      fallback={
        <span className="inline-block w-28">
          <span className="sr-only">Tagesablauf</span>
        </span>
      }
    >
      <Name />
    </Suspense>
  );
}

async function Name() {
  await connection();
  const edition = await getCurrentEdition();
  return edition?.name ?? "Tagesablauf";
}
