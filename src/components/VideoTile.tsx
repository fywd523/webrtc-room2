"use client";
import type { Participant } from '@/lib/types';
import { Mic, MicOff, ScreenShare, User, VideoOff } from 'lucide-react';
import React, { useEffect, useRef } from 'react';

interface VideoTileProps {
  participant: Participant;
}

export function VideoTile({ participant }: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVideoOff = !participant.stream?.getVideoTracks().some(t => t.enabled) && !participant.isScreen;

  useEffect(() => {
    if (videoRef.current && participant.stream) {
      videoRef.current.srcObject = participant.stream;
    }
  }, [participant.stream]);
  
  return (
    <div className="relative bg-muted rounded-lg overflow-hidden shadow-lg aspect-video flex items-center justify-center border-2 border-transparent hover:border-primary transition-all duration-300 group">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={participant.isLocal}
        className={`h-full w-full object-cover transition-opacity duration-300 ${isVideoOff ? 'opacity-0' : 'opacity-100'}`}
      />
      
      {isVideoOff && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm space-y-4">
          <div className="p-5 bg-muted rounded-full">
            <User className="w-16 h-16 text-muted-foreground" />
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <VideoOff className="w-5 h-5" />
            <span className="font-semibold">Camera is off</span>
          </div>
        </div>
      )}

      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between p-2 bg-black/50 rounded-md transition-opacity duration-300 opacity-100">
        <div className="flex items-center gap-2 min-w-0">
          {participant.isScreen ? (
            <ScreenShare className="text-white h-5 w-5 shrink-0" />
          ) : (
            <User className="text-white h-5 w-5 shrink-0" />
          )}
          <span className="text-white font-semibold truncate" title={participant.name}>
            {participant.name}
          </span>
        </div>
        
        <div className="p-1.5 bg-black/40 rounded-full flex items-center justify-center shrink-0">
          {participant.stream?.getAudioTracks().some(t => t.enabled) ? (
            <Mic className="text-white h-4 w-4" />
          ) : (
            <MicOff className="text-red-500 h-4 w-4" />
          )}
        </div>
      </div>
    </div>
  );
}
