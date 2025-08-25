// pages/api/socket.ts
import { Server, type Socket } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import type { NextApiRequest, NextApiResponse } from 'next';
import type { Socket as NetSocket } from 'net';

// 扩展类型，允许在 Node.js HTTP server 上挂载 io 实例
interface SocketServer extends HTTPServer {
  io?: Server;
}
interface SocketWithIO extends NetSocket {
  server: SocketServer;
}
interface NextApiResponseWithSocket extends NextApiResponse {
  socket: SocketWithIO;
}

// 内存存储房间和用户（生产环境建议用 Redis 或数据库）
const rooms: Record<string, Record<string, { name: string }>> = {};

// 关闭 bodyParser，避免和 Socket.IO 冲突
export const config = {
  api: {
    bodyParser: false,
  },
};

const socketHandler = (req: NextApiRequest, res: NextApiResponseWithSocket) => {
  // 如果已经有 io 实例，直接返回
  if (res.socket.server.io) {
    console.log('✅ Socket.IO server 已经在运行');
    res.end();
    return;
  }

  console.log('🚀 初始化 Socket.IO server...');

  const httpServer: SocketServer = res.socket.server;
  const io = new Server(httpServer, {
    path: '/api/socket', // 去掉 addTrailingSlash，保持和客户端一致
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // 挂载到 server，避免重复初始化
  res.socket.server.io = io;

  io.on('connection', (socket: Socket) => {
    console.log('🔌 用户连接:', socket.id);

    socket.on('join-room', ({ roomId, userName }) => {
      if (!rooms[roomId]) rooms[roomId] = {};

      // 把已有用户发给新用户
      socket.emit('existing-users', { ...rooms[roomId] });

      // 新用户加入
      rooms[roomId][socket.id] = { name: userName };
      socket.join(roomId);
      console.log(`👤 ${userName} (${socket.id}) 加入房间 ${roomId}`);

      // 通知其他人
      socket.to(roomId).emit('user-connected', { userId: socket.id, userName });

      socket.on('disconnect', () => {
        console.log('❌ 用户断开:', socket.id);
        if (rooms[roomId]) {
          delete rooms[roomId][socket.id];
          socket.to(roomId).emit('user-disconnected', socket.id);

          if (Object.keys(rooms[roomId]).length === 0) {
            delete rooms[roomId];
            console.log(`🗑️ 房间 ${roomId} 已被清空并删除`);
          }
        }
      });

      // WebRTC 信令转发
      socket.on('offer', (payload) => {
        io.to(payload.target).emit('offer', { ...payload, from: socket.id, userName });
      });

      socket.on('answer', (payload) => {
        io.to(payload.target).emit('answer', { ...payload, from: socket.id, userName });
      });

      socket.on('ice-candidate', (payload) => {
        io.to(payload.target).emit('ice-candidate', { ...payload, from: socket.id });
      });
    });
  });

  res.end();
};

export default socketHandler;
