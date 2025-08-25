import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

export function useSocket(roomId: string, userName: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      // 1) 先触发一次 API 路由，确保 server 端初始化 io
      try {
        await fetch('/api/socket', { cache: 'no-store' }); // 防止被缓存
      } catch (e) {
        console.error('Prime /api/socket failed:', e);
      }

      // 2) 再发起 WebSocket 连接
      const s = io(undefined, {
        path: '/api/socket',
        transports: ['websocket'], // 仍然只用 websocket
        withCredentials: true,
        autoConnect: true,
      });

      s.on('connect', () => {
        console.log('✅ socket connected:', s.id);
        s.emit('join-room', { roomId, userName });
      });

      s.on('connect_error', (err) => {
        console.error('❌ socket connect_error:', err.message);
      });

      if (!cancelled) {
        socketRef.current = s;
        setSocket(s);
      }
    };

    boot();

    return () => {
      cancelled = true;
      if (socketRef.current) {
        console.log('🔌 disconnect socket');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
    };
  }, [roomId, userName]);

  return socket;
}
