import { Mic, MicOff, Video, VideoOff, ScreenShare, PhoneOff, MessageSquare, Settings, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type ControlBarProps = {
  isAudioMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onLeave: () => void;
  onToggleChat: () => void;
  onOpenSettings: () => void;
  onInvite: () => void;
};

const ControlButton = ({ tooltip, onClick, variant = "secondary", className = "", children }: { tooltip: string, onClick: () => void, variant?: "secondary" | "destructive", className?: string, children: React.ReactNode }) => (
    <TooltipProvider delayDuration={100}>
        <Tooltip>
            <TooltipTrigger asChild>
                <Button variant={variant} size="icon" className={`rounded-full h-12 w-12 ${className}`} onClick={onClick}>
                    {children}
                </Button>
            </TooltipTrigger>
            <TooltipContent>
                <p>{tooltip}</p>
            </TooltipContent>
        </Tooltip>
    </TooltipProvider>
)

export function ControlBar({
  isAudioMuted,
  isVideoEnabled,
  isScreenSharing,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onLeave,
  onToggleChat,
  onOpenSettings,
  onInvite,
}: ControlBarProps) {
  return (
    <div className="p-4 bg-card/80 backdrop-blur-sm border-t">
      <div className="flex justify-center items-center gap-4">
        <ControlButton tooltip={isAudioMuted ? "Unmute" : "Mute"} onClick={onToggleAudio}>
            {isAudioMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
        </ControlButton>
        <ControlButton tooltip={isVideoEnabled ? "Turn off camera" : "Turn on camera"} onClick={onToggleVideo}>
            {isVideoEnabled ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
        </ControlButton>
        <ControlButton tooltip={isScreenSharing ? "Stop sharing" : "Share screen"} onClick={onToggleScreenShare}>
            <ScreenShare className={`h-6 w-6 ${isScreenSharing ? 'text-primary' : ''}`} />
        </ControlButton>
        
        <div className="w-8" />
        
        <ControlButton tooltip="Leave call" onClick={onLeave} variant="destructive" className="bg-red-600 hover:bg-red-700">
            <PhoneOff className="h-6 w-6" />
        </ControlButton>
        
        <div className="w-8" />

        <ControlButton tooltip="Invite" onClick={onInvite}>
            <UserPlus className="h-6 w-6" />
        </ControlButton>
        <ControlButton tooltip="Chat" onClick={onToggleChat}>
            <MessageSquare className="h-6 w-6" />
        </ControlButton>
        <ControlButton tooltip="Settings" onClick={onOpenSettings}>
            <Settings className="h-6 w-6" />
        </ControlButton>
      </div>
    </div>
  );
}
