import { RoomClient } from './RoomClient';
import type { Metadata } from 'next';
import { Suspense } from 'react';

type RoomPageProps = {
  params: { roomId: string };
  searchParams: { [key: string]: string | string[] | undefined };
};

export const metadata: Metadata = {
  title: 'VueRTC Room',
};

// This is the server component wrapper.
export default async function RoomPage({ params, searchParams }: RoomPageProps) {
  const roomId = (await params).roomId; // 这里需要 await
  const name = await searchParams;      // searchParams 也要 await
  const userName = typeof name.name === 'string' ? name.name : 'Guest';

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RoomClient roomId={roomId} userName={userName} />
    </Suspense>
  );
}
