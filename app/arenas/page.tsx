import { auth } from "@clerk/nextjs/server";
import { OpenArenasHub } from "@/components/rooms/open-arenas-hub";

export default async function ArenasPage() {
  await auth.protect();
  return <OpenArenasHub />;
}
