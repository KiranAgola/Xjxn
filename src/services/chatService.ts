import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  getDocs,
  limit
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Message, Room } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';

export const chatService = {
  async getRoomByHash(wifiHash: string): Promise<Room | null> {
    const path = 'rooms';
    try {
      const q = query(collection(db, path), where('wifiHash', '==', wifiHash), limit(1));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Room;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async createRoom(name: string, wifiHash: string): Promise<string> {
    const path = 'rooms';
    try {
      const docRef = await addDoc(collection(db, path), {
        name,
        wifiHash,
        createdAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return '';
    }
  },

  subscribeToMessages(roomId: string, callback: (messages: Message[]) => void) {
    const path = `rooms/${roomId}/messages`;
    const q = query(
      collection(db, path),
      orderBy('timestamp', 'asc'),
      limit(100)
    );

    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Message[];
      callback(messages);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async sendMessage(roomId: string, text: string, senderId: string, senderName: string) {
    const path = `rooms/${roomId}/messages`;
    try {
      await addDoc(collection(db, path), {
        text,
        senderId,
        senderName,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
};
