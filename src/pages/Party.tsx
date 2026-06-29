import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Users, Search, Send, LogOut, Crown, Target } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { db, collection, addDoc, doc, setDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp } from "../lib/firebase";

interface ChatMessage {
  id: string;
  username: string;
  text: string;
  timestamp: any;
}

interface PartyMember {
  uid: string;
  username: string;
  class: string;
  level: number;
  isLeader: boolean;
}

export default function Party() {
  const { profile, user } = useAuth();
  const { showToast } = useApp();
  const [inParty, setInParty] = useState(false);
  const [isLeader] = useState(true);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<PartyMember[]>([]);
  const [partyId, setPartyId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Listen to party chat and members if in a party
  useEffect(() => {
    if (!partyId || !user) return;

    const chatUnsubscribe = onSnapshot(
      query(collection(db, `parties/${partyId}/chat`), orderBy("timestamp", "asc")),
      (snapshot) => {
        const chatData: ChatMessage[] = snapshot.docs.map((doc) => ({
          id: doc.id,
          username: doc.data().username || "Anonymous",
          text: doc.data().text || "",
          timestamp: doc.data().timestamp,
        }));
        setMessages(chatData);
      }
    );

    const membersUnsubscribe = onSnapshot(collection(db, `parties/${partyId}/members`), (snapshot) => {
      const membersData: PartyMember[] = snapshot.docs.map((doc) => ({
        uid: doc.data().uid,
        username: doc.data().username,
        class: doc.data().class,
        level: doc.data().level,
        isLeader: doc.data().isLeader,
      }));
      setMembers(membersData);
    });

    return () => {
      chatUnsubscribe();
      membersUnsubscribe();
    };
  }, [partyId, user]);

  const createParty = async () => {
    if (!user) return;
    try {
      const newPartyRef = await addDoc(collection(db, "parties"), {
        name: `${profile?.username}'s Party`,
        leader: user.uid,
        createdAt: serverTimestamp(),
        xp: 0,
        goal: 10000,
      });
      
      await setDoc(doc(db, `parties/${newPartyRef.id}/members/${user.uid}`), {
        uid: user.uid,
        username: profile?.username,
        class: profile?.class,
        level: profile?.level,
        isLeader: true,
        joinedAt: serverTimestamp(),
      });

      setPartyId(newPartyRef.id);
      setInParty(true);
      showToast("Party created!", "success");
    } catch (error) {
      console.error("Create party error:", error);
      showToast("Failed to create party", "error");
    }
  };

  const findParty = () => {
    setInParty(true);
    showToast("Party feature coming soon - create a party instead!", "info");
  };

  const sendMessage = async () => {
    if (!message.trim() || !partyId || !user) return;
    try {
      await addDoc(collection(db, `parties/${partyId}/chat`), {
        username: profile?.username || "You",
        text: message,
        timestamp: serverTimestamp(),
      });
      setMessage("");
    } catch (error) {
      console.error("Send message error:", error);
      showToast("Failed to send message", "error");
    }
  };

  const leaveParty = async () => {
    if (!partyId || !user) return;
    try {
      await deleteDoc(doc(db, `parties/${partyId}/members/${user.uid}`));
      setPartyId(null);
      setInParty(false);
      setMessages([]);
      setMembers([]);
      showToast("Left the party", "info");
    } catch (error) {
      console.error("Leave party error:", error);
      showToast("Failed to leave party", "error");
    }
  };

  if (!inParty) {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
        <h1 className="font-display text-2xl glow-text mb-6">Party</h1>
        <p className="font-ui text-text-secondary mb-8 text-center">
          Hunt together. Rise together. No hunter walks alone.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass p-8 text-center card-hover" onClick={createParty}>
            <Users className="mx-auto mb-4 text-accent-glow" size={40} />
            <h2 className="font-display text-lg mb-2">Create Party</h2>
            <p className="font-ui text-text-secondary text-sm">Form your squad and set shared goals</p>
          </div>
          <div className="glass p-8 text-center card-hover" onClick={findParty}>
            <Search className="mx-auto mb-4 text-gold" size={40} />
            <h2 className="font-display text-lg mb-2">Find Party</h2>
            <p className="font-ui text-text-secondary text-sm">Join an existing hunting party</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl glow-text">{profile?.username}'s Party</h1>
        <button className="text-danger font-ui text-sm flex items-center gap-1" onClick={leaveParty}>
          <LogOut size={14} /> Leave
        </button>
      </div>

      <div className="glass p-4 mb-4">
        <h3 className="font-ui font-bold mb-3">Members ({members.length})</h3>
        {members.length === 0 ? (
          <p className="text-text-muted text-sm font-ui text-center py-4">No members yet. Invite hunters to join!</p>
        ) : (
          <div className="space-y-2">
            {members.map((m) => (
              <div key={m.uid} className="flex items-center gap-3 p-2 bg-elevated rounded-lg">
                <div className="w-8 h-8 rounded-full bg-accent/30 flex items-center justify-center font-ui text-sm">
                  {m.username?.[0] || "?"}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-ui font-bold text-sm">{m.username || "Anonymous"}</span>
                    {m.isLeader && <Crown size={12} className="text-gold" />}
                  </div>
                  <span className="text-text-muted text-xs">{m.class || "Unknown"} · Lv.{m.level || 1}</span>
                </div>
                {isLeader && !m.isLeader && (
                  <button className="text-danger text-xs font-ui">Kick</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass p-4">
        <h3 className="font-ui font-bold mb-3">Party Chat</h3>
        <div className="h-48 overflow-y-auto mb-3 space-y-2">
          {messages.length === 0 ? (
            <p className="text-text-muted text-sm font-ui text-center py-4">No messages yet. Start the conversation!</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="text-sm">
                <span className="font-ui font-bold text-accent-glow">{m.username}: </span>
                <span className="font-ui text-text-secondary">{m.text}</span>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>
        <div className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Message your party..."
            className="flex-1 bg-elevated border border-border rounded-lg px-3 py-2 font-ui text-sm outline-none focus:border-accent"
          />
          <button className="btn-primary px-4 py-2" onClick={sendMessage}>
            <Send size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
