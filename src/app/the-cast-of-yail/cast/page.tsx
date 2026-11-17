import type { Metadata } from "next";
import CastDesk from "@/components/cast-of-yail/CastDesk";
import CastShell from "@/components/cast-of-yail/CastShell";
import { getCastOfYail, publishedCast } from "@/lib/cast-of-yail/load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Cast · The Cast of YAIL",
  description: "Reyansh, Leon, SAM, Lisa, Kathy, and Savvana. The people in the Bangalore sitcom.",
};

export default async function CastPeoplePage() {
  const bundle = publishedCast(await getCastOfYail());
  return (
    <CastShell show={bundle.show} active="cast">
      <CastDesk people={bundle.people} />
    </CastShell>
  );
}
