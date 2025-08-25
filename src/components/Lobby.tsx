"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Video } from "lucide-react";

type LobbyContentProps = {
  initialRoomId?: string;
};

export function LobbyContent({ initialRoomId }: LobbyContentProps) {
  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState(initialRoomId || "");
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // This effect ensures the roomId state is correctly set from either the prop or a URL query param.
    // The initial state is set directly from the prop, and this effect handles updates or query params.
    const queryRoomId = searchParams.get('roomId');
    if (queryRoomId) {
      setRoomId(queryRoomId);
    } else if (initialRoomId) {
      setRoomId(initialRoomId);
    }
  }, [initialRoomId, searchParams]);

  const handleJoinRoom = () => {
    if (name && roomId) {
      router.push(`/room/${roomId}?name=${encodeURIComponent(name)}`);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center items-center gap-3 mb-2">
            <Video className="w-8 h-8 text-primary" />
            <CardTitle className="text-3xl font-bold">VueRTC</CardTitle>
          </div>
          <CardDescription>Join or create a room to start a video call.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Your Name</Label>
            <Input
              id="name"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-base"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="room-id">Room ID</Label>
            <Input
              id="room-id"
              placeholder="Enter room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="text-base"
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button
            onClick={handleJoinRoom}
            disabled={!name || !roomId}
            className="w-full font-bold text-lg"
            size="lg"
          >
            Join Room
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
