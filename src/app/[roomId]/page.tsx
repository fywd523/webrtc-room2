import { Suspense } from "react";
import { LobbyContent } from "@/components/Lobby";

type LobbyPageWithRoomProps = {
  params: { roomId: string };
};

// This is a Server Component. It fetches data and passes it to Client Components.
export default async function LobbyPageWithRoom({ params }: LobbyPageWithRoomProps) {
  // We can directly access params here and pass the primitive value to the client component.
  const roomId = params.roomId;

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LobbyContent initialRoomId={roomId} />
    </Suspense>
  );
}
