import { auth } from "@clerk/nextjs/server";
import { ArenaDashboard } from "@/components/rooms/arena-dashboard";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  await auth.protect();
  const { roomId } = await params;

  return <ArenaDashboard roomId={roomId} />;
}
