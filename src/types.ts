export interface Message {
  id?: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: any;
}

export interface Room {
  id?: string;
  name: string;
  wifiHash: string;
  createdAt: any;
}
