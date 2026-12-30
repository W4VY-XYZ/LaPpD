import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { JoinInviteCard } from "@/components/rooms/join-invite-card";

async function JoinInviteLoader({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await params;
  return <JoinInviteCard inviteCode={inviteCode} />;
}

export default function JoinRoomPage({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <JoinInviteLoader params={params} />
    </Suspense>
  );
}
