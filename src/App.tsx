import React, { useState, useEffect, useRef } from 'react';
import { Send, Hash, User, Wifi, Users, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { chatService } from './services/chatService';
import { getWifiHash } from './services/network';
import { auth, ensureAuth, signInWithGoogle, logout } from './lib/firebase';
import { Message, Room } from './types';
import { LogIn } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [nickname, setNickname] = useState(localStorage.getItem('chat_nickname') || '');
  const [isNominated, setIsNominated] = useState(!!nickname);
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [networkId, setNetworkId] = useState('');
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const globalHash = 'global-relay-mesh';
        setNetworkId('WORLDWIDE');

        const u = await ensureAuth();
        
        // If there's a user but they are anonymous (from old code), sign them out to force Google
        if (u && u.isAnonymous) {
          await logout();
          setUser(null);
          setLoading(false);
          return;
        }

        if (u) {
          setUser(u);
          
          let existingRoom = await chatService.getRoomByHash(globalHash);
          if (!existingRoom) {
            const roomId = await chatService.createRoom("SARJUDAS Lounge", globalHash);
            if (!roomId) throw new Error("Failed to create room.");
            existingRoom = { id: roomId, name: "SARJUDAS Lounge", wifiHash: globalHash, createdAt: null };
          }
          setRoom(existingRoom);

          if (!nickname) {
            const name = u.displayName || '';
            setNickname(name);
            localStorage.setItem('chat_nickname', name);
            if (name) setIsNominated(true);
          }
        }
      } catch (err: any) {
        console.error("Initialization error:", err);
        setError("Connection issue: " + (err.message || String(err)));
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      const u = await signInWithGoogle();
      setUser(u);
      
      const hash = 'global-relay-mesh';
      setNetworkId('WORLDWIDE');

      let existingRoom = await chatService.getRoomByHash(hash);
      if (!existingRoom) {
        const roomId = await chatService.createRoom("SARJUDAS Lounge", hash);
        existingRoom = { id: roomId, name: "SARJUDAS Lounge", wifiHash: hash, createdAt: null };
      }
      setRoom(existingRoom);

      const name = u.displayName || nickname || 'Node_User';
      setNickname(name);
      localStorage.setItem('chat_nickname', name);
      setIsNominated(true);
    } catch (err: any) {
      console.error("Login Error:", err);
      setError("Login failed: " + (err.message || "Please try again."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (room?.id && isNominated) {
      const unsubscribe = chatService.subscribeToMessages(room.id, (msgs) => {
        setMessages(msgs);
        setTimeout(() => {
          scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      });
      return () => unsubscribe();
    }
  }, [room?.id, isNominated]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim()) {
      localStorage.setItem('chat_nickname', nickname);
      setIsNominated(true);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && room?.id && user) {
      const text = inputText;
      const oldText = inputText;
      setInputText('');
      try {
        await chatService.sendMessage(room.id, text, user.uid, nickname);
      } catch (err: any) {
        console.error("Failed to send:", err);
        setInputText(oldText);
        // Only set error if it's not a permission error (which we handle specially)
        if (!err.message.includes('permissions')) {
          setError("Message failed: " + err.message);
        } else {
          alert("Permission denied. You might need to sign in again.");
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-bg-main text-white font-sans">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="mb-4"
        >
          <Wifi className="w-10 h-10 text-cyan-500" />
        </motion.div>
        <span className="text-[10px] font-bold text-text-dim uppercase tracking-[0.3em] animate-pulse">Syncing Nodes...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-bg-main text-white font-sans p-6 text-center">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20 mb-6">
          <Wifi className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-display font-bold mb-2 uppercase tracking-tight">Relay Failure</h2>
        <p className="text-text-muted text-sm max-w-xs mb-8">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-bg-card border border-border-dim rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-zinc-800 transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-bg-main flex flex-col items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-bg-sidebar border border-border-dim p-10 rounded-2xl shadow-2xl text-center"
        >
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 blur-2xl rounded-full"></div>
              <div className="relative p-6 bg-bg-card rounded-3xl border border-border-dim">
                <Wifi className="w-12 h-12 text-cyan-500" />
              </div>
            </div>
          </div>
          <h1 className="text-3xl font-display font-bold text-white mb-3 uppercase tracking-tight">SARJUDAS</h1>
          <p className="text-text-muted mb-10 text-sm leading-relaxed">Connect with people spanning the globe in a secure, instant relay network.</p>
          
          <button 
            onClick={handleGoogleLogin}
            className="w-full bg-white text-black hover:bg-zinc-200 font-bold py-4 rounded-xl transition-all shadow-xl flex items-center justify-center space-x-3 group"
          >
            <LogIn className="w-5 h-5" />
            <span className="text-xs uppercase tracking-widest">Sign in with Google</span>
          </button>

          <p className="mt-8 text-[9px] text-text-dim uppercase tracking-[0.2em] font-bold">Encrypted Global Communication Relay</p>
        </motion.div>
      </div>
    );
  }

  if (!isNominated) {
    return (
      <div className="min-h-screen bg-bg-main flex flex-col items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-bg-sidebar border border-border-dim p-10 rounded-2xl shadow-2xl"
        >
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 blur-xl rounded-full"></div>
              <div className="relative p-5 bg-bg-card rounded-full border border-border-dim">
                <Users className="w-12 h-12 text-cyan-500" />
              </div>
            </div>
          </div>
          <h1 className="text-3xl font-display font-bold text-white text-center mb-2 uppercase tracking-tight">Identity</h1>
          <p className="text-text-muted text-center mb-10 text-sm leading-relaxed">Choose your nickname to start chatting.</p>
          
          <form onSubmit={handleJoin} className="space-y-6">
            <div>
              <label className="block text-[10px] font-bold text-text-dim uppercase tracking-[0.2em] mb-3">Your Nickname</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <input 
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Node_Delta"
                  className="w-full bg-bg-main border border-border-dim text-white pl-12 pr-4 py-4 rounded-xl focus:outline-none focus:border-cyan-500/50 transition-all placeholder-text-dim/50 font-medium"
                  maxLength={20}
                  required
                />
              </div>
            </div>
            <button 
              type="submit"
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-cyan-900/20 uppercase tracking-widest text-xs"
            >
              Start Chatting
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-bg-main flex font-sans text-white overflow-hidden">
      {/* Sidebar - Local Mesh Info */}
      <aside className="hidden lg:flex w-80 bg-bg-sidebar border-r border-border-dim flex-col shrink-0">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-3 h-3 bg-cyan-500 rounded-full shadow-[0_0_8px_rgba(6,182,212,0.6)]"></div>
            <h1 className="text-xs font-bold tracking-[0.2em] uppercase text-cyan-500">SARJUDAS</h1>
          </div>
          
          <div className="space-y-6">
            <div>
              <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold mb-4">Relay Info</p>
              <div className="p-4 bg-bg-card rounded-xl border border-border-dim shadow-inner">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-white truncate pr-2">{room?.name}</span>
                  <span className="text-[9px] text-cyan-500 font-bold px-1.5 py-0.5 bg-cyan-500/10 rounded uppercase">Online</span>
                </div>
                <p className="text-[10px] text-text-muted font-mono truncate">ID: {networkId}</p>
              </div>
            </div>

            <div>
              <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold mb-4">Nearby Peers</p>
              <div className="space-y-2">
                {[...new Set(messages.map(m => m.senderName))].slice(0, 5).map(peer => (
                  <div key={peer} className="flex items-center gap-3 p-2 rounded-lg hover:bg-bg-card transition-colors">
                    <div className="w-8 h-8 rounded-full bg-bg-card border border-border-dim flex items-center justify-center text-[10px] font-bold text-text-muted">
                      {peer.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-text-muted truncate">{peer}</span>
                        <span className="text-[8px] text-cyan-500 font-bold uppercase">Linked</span>
                      </div>
                    </div>
                  </div>
                ))}
                {messages.length === 0 && (
                  <p className="text-[10px] text-text-dim italic px-2">Waiting for peers...</p>
                )}
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-auto p-8 border-t border-border-dim bg-[#0E0E10]">
          <div className="flex items-center gap-4">
            {user.photoURL ? (
              <img src={user.photoURL} alt={nickname} className="w-10 h-10 rounded-full border border-border-dim" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-600 border border-border-dim shadow-lg"></div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{nickname}</p>
              <p className="text-[10px] text-text-dim uppercase tracking-tighter">Authorized Node</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border-dim flex items-center justify-between px-8 bg-[#0C0C0E]/80 backdrop-blur-md shrink-0">
          <div className="flex items-center space-x-4">
            <div className="lg:hidden w-3 h-3 bg-cyan-500 rounded-full shadow-[0_0_8px_rgba(6,182,212,0.6)]"></div>
            <div>
              <h2 className="font-semibold text-sm tracking-tight">{room?.name || 'SARJUDAS Lounge'}</h2>
              <div className="flex items-center text-[10px] text-text-dim font-bold uppercase tracking-[0.15em] mt-0.5">
                <span className="">Global Relay Active</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="flex items-center bg-bg-card px-4 py-2 rounded-lg border border-border-dim">
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse mr-3" />
              <span className="text-xs font-semibold">{nickname}</span>
            </div>
            <button 
              onClick={async () => {
                await logout();
                setUser(null);
                setIsNominated(false);
                localStorage.removeItem('chat_nickname');
              }}
              className="p-2 hover:bg-bg-card rounded-lg text-text-dim hover:text-white transition-colors"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
          <div className="max-w-4xl mx-auto w-full pt-4">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => {
                const isMe = msg.senderId === user?.uid;
                const nextMsg = messages[idx + 1];
                const isGroupEnd = !nextMsg || nextMsg.senderId !== msg.senderId;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} ${isGroupEnd ? 'mb-8' : 'mb-2'}`}
                  >
                    {!isMe && ! (idx > 0 && messages[idx-1].senderId === msg.senderId) && (
                      <span className="text-[10px] font-bold text-text-dim mb-2 ml-2 uppercase tracking-[0.2em]">{msg.senderName}</span>
                    )}
                    <div 
                      className={`max-w-[75%] px-5 py-3 rounded-2xl text-sm leading-relaxed ${
                        isMe 
                          ? 'bg-cyan-600 text-white rounded-tr-none shadow-lg shadow-cyan-900/10' 
                          : 'bg-bg-card text-white rounded-tl-none border border-border-dim shadow-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {isGroupEnd && (
                      <span className={`text-[9px] text-text-dim mt-2 uppercase tracking-widest font-bold ${isMe ? 'mr-2' : 'ml-2'}`}>
                        {msg.timestamp?.toDate?.() ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(msg.timestamp.toDate()) : 'Just now'}
                        {isMe && ' • Delivered'}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={scrollRef} />
          </div>
        </main>

        <footer className="p-6 border-t border-border-dim bg-[#0C0C0E] shrink-0">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex items-center space-x-4">
            <div className="flex-1 relative">
              <input 
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a message..."
                className="w-full bg-bg-main border border-border-dim text-white px-6 py-4 rounded-xl focus:outline-none focus:border-cyan-500/50 transition-all shadow-inner placeholder-text-dim"
                autoFocus
              />
            </div>
            <button 
              type="submit"
              disabled={!inputText.trim()}
              className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-30 disabled:hover:bg-cyan-600 px-6 py-4 rounded-xl flex items-center justify-center transition-all shadow-lg shadow-cyan-900/20 active:scale-95 text-white text-xs font-bold uppercase tracking-widest"
            >
              <span className="hidden sm:inline mr-2">Send</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}
