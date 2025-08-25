"use client";

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { VideoTile } from '@/components/VideoTile';
import { ControlBar } from '@/components/ControlBar';
import { ChatPanel } from '@/components/ChatPanel';
import { SettingsDialog } from '@/components/SettingsDialog';
import { type Participant, type Message } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useSocket } from '@/hooks/useSocket';

type RoomClientProps = {
  roomId: string;
  userName: string;
};

export function RoomClient({ roomId, userName }: RoomClientProps) {
  const router = useRouter();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerConnections = useRef<Record<string, RTCPeerConnection>>({});
  const { toast } = useToast();
  const socket = useSocket(roomId, userName);

  const setupLocalMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      const localParticipant: Participant = {
        id: 'local',
        name: `${userName} (You)`,
        stream: stream,
        isLocal: true,
      };
      setParticipants(prev => {
        if (prev.find(p => p.isLocal)) return prev;
        return [localParticipant, ...prev];
      });
      return stream;
    } catch (error) {
      console.error('Error accessing media devices.', error);
      toast({
        title: "Error",
        description: "Could not access camera or microphone.",
        variant: "destructive"
      });
      return null;
    }
  }, [userName, toast]);

  const createPeerConnection = useCallback((userId: string, stream: MediaStream) => {
    if (peerConnections.current[userId]) {
        console.log("Peer connection already exists for", userId);
        return peerConnections.current[userId];
    }
    console.log("Creating new peer connection for", userId);
    const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('ice-candidate', {
          target: userId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      console.log("Track received from", userId);
      setParticipants(prev => {
          const participantExists = prev.some(p => p.id === userId);
          if (!participantExists) {
             console.log("Participant not found, cannot add track", userId);
             return prev;
          }
          return prev.map(p => {
            if (p.id === userId) {
              return { ...p, stream: event.streams[0] };
            }
            return p;
          });
      });
    };
    
    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    peerConnections.current[userId] = pc;
    return pc;
  }, [socket]);


  useEffect(() => {
    if (!socket) return;
  
    setupLocalMedia().then(stream => {
      if (!stream) return;
  
      socket.on('user-connected', ({ userId, userName: newUserName }) => {
        if(userId === socket.id) return;
        toast({ title: `${newUserName} has joined the room.` });

        console.log('user-connected', userId, newUserName);

        const pc = createPeerConnection(userId, stream);
        pc.createOffer()
          .then(offer => pc.setLocalDescription(offer))
          .then(() => {
            socket.emit('offer', {
              target: userId,
              sdp: pc.localDescription,
            });
          });
        
        setParticipants(prev => {
          if (prev.some(p => p.id === userId)) return prev;
          return [...prev, { id: userId, name: newUserName, stream: new MediaStream(), isLocal: false }];
        });
      });
  
      socket.on('offer', async (payload) => {
        if (payload.from === socket.id) return;
        console.log('offer received from', payload.from);

        setParticipants(prev => {
            if (prev.some(p => p.id === payload.from)) return prev;
            return [...prev, { id: payload.from, name: payload.userName, stream: new MediaStream(), isLocal: false }];
        });

        const pc = createPeerConnection(payload.from, stream);
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', {
          target: payload.from,
          sdp: pc.localDescription,
        });
      });
  
      socket.on('answer', (payload) => {
        if (payload.from === socket.id) return;
        console.log('answer received from', payload.from);
        const pc = peerConnections.current[payload.from];
        if (pc) {
          pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        }
      });
  
      socket.on('ice-candidate', (payload) => {
        if (payload.from === socket.id) return;
        const pc = peerConnections.current[payload.from];
        if (pc) {
          pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        }
      });
      
      socket.on('user-disconnected', (userId) => {
        if (userId === socket.id) return;
        toast({ title: `A user has left the room.` });
        console.log('user-disconnected', userId);
        peerConnections.current[userId]?.close();
        delete peerConnections.current[userId];
        setParticipants(prev => prev.filter(p => p.id !== userId));
      });

      // Handle existing users
      socket.on('existing-users', (users) => {
        console.log('existing-users', users);
        const newParticipants: Participant[] = [];
        
        Object.entries(users).forEach(([userId, userData]) => {
          const { name } = userData as { name: string };
           if (userId === socket.id) return;

          newParticipants.push({ id: userId, name: name, stream: new MediaStream(), isLocal: false });

          const pc = createPeerConnection(userId, stream);
          pc.createOffer()
            .then(offer => pc.setLocalDescription(offer))
            .then(() => {
              socket.emit('offer', {
                target: userId,
                sdp: pc.localDescription,
              });
            });
        });

        setParticipants(prev => {
            // Filter out any existing participants that are also in the new list to avoid duplicates
            const filteredPrev = prev.filter(p => !newParticipants.some(np => np.id === p.id) || p.isLocal);
            return [...filteredPrev, ...newParticipants];
        });
      });

    });

    return () => {
        console.log("Cleaning up RoomClient");
        localStream?.getTracks().forEach(track => track.stop());
        screenStreamRef.current?.getTracks().forEach(track => track.stop());
        Object.values(peerConnections.current).forEach(pc => pc.close());
        peerConnections.current = {};
        socket?.disconnect();
    };
  }, [socket, setupLocalMedia, createPeerConnection, toast, userName]);

  const onLeave = () => {
    router.push('/');
  };

  const toggleAudio = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsAudioMuted(prev => !prev);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsVideoEnabled(prev => !prev);
    }
  };
  
  const toggleScreenShare = async () => {
    // Screen sharing with multiple peers is complex and not fully implemented here
    toast({
        title: "Screen Sharing",
        description: "Screen sharing is not fully supported in this demo.",
    });
  };

  const sendMessage = (text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      senderName: userName,
      isLocal: true,
    };
    setMessages(prev => [...prev, newMessage]);
    // Socket.io chat functionality would go here
  };

  const handleInvite = () => {
    const roomUrl = `${window.location.origin}/${roomId}`;
    const invitationTime = new Date().toLocaleString();
    const inviteText = `
会议邀请

邀请人: ${userName}
邀请时间: ${invitationTime}
房间号: ${roomId}

点击下方链接即可一键加入会议：
${roomUrl}
    `.trim();

    navigator.clipboard.writeText(inviteText).then(() => {
        toast({
            title: "邀请信息已复制",
            description: "邀请链接和详情已复制到您的剪贴板。",
        })
    }).catch(err => {
        console.error('Failed to copy: ', err);
        toast({
            title: "复制失败",
            description: "无法复制邀请信息，请手动分享。",
            variant: "destructive",
        })
    });
  }
  
  return (
    <div className="flex flex-col h-screen bg-card text-card-foreground">
      <header className="p-4 border-b">
        <h1 className="text-xl font-bold">Room: {roomId}</h1>
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        <div className="grid gap-4 w-full grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {participants.map(p => (
            <VideoTile key={p.id} participant={p} />
          ))}
        </div>
      </main>
      <ControlBar
        isAudioMuted={isAudioMuted}
        isVideoEnabled={isVideoEnabled}
        isScreenSharing={isScreenSharing}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={toggleScreenShare}
        onLeave={onLeave}
        onToggleChat={() => setIsChatOpen(prev => !prev)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onInvite={handleInvite}
      />
      <ChatPanel 
        isOpen={isChatOpen}
        onOpenChange={setIsChatOpen}
        messages={messages}
        onSendMessage={sendMessage}
      />
      <SettingsDialog
        isOpen={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
      />
    </div>
  );
}
