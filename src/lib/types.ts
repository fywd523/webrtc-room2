export type Participant = {
  id: string;
  name: string;
  stream: MediaStream;
  isLocal: boolean;
  isScreen?: boolean;
};

export type Message = {
  id: string;
  text: string;
  senderName: string;
  isLocal: boolean;
};
