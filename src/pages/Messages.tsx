import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { Send, ArrowLeft, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";

interface Message {
  id: string;
  content: string;
  sender_id: string;
  receiver_id: string;
  created_at: string;
  read: boolean | null;
}

interface Conversation {
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  last_message: string;
  last_message_time: string;
  unread_count: number;
}

const Messages = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedUserProfile, setSelectedUserProfile] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
  }, [user]);

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser);
      markMessagesAsRead(selectedUser);
      fetchUserProfile(selectedUser);
    }
  }, [selectedUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const newMsg = payload.new as Message;
          if (newMsg.sender_id === selectedUser || newMsg.receiver_id === selectedUser) {
            if (newMsg.sender_id === selectedUser && newMsg.receiver_id === user?.id) {
              setMessages(prev => [...prev, newMsg]);
              markMessagesAsRead(selectedUser);
            }
          }
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedUser, user]);

  const fetchUserProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single();
    
    setSelectedUserProfile(data);
  };

  const fetchConversations = async () => {
    const { data: messagesData } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
      .order("created_at", { ascending: false });

    if (!messagesData) return;

    const userIds = new Set<string>();
    messagesData.forEach(msg => {
      if (msg.sender_id !== user?.id) userIds.add(msg.sender_id);
      if (msg.receiver_id !== user?.id) userIds.add(msg.receiver_id);
    });

    const { data: profiles } = await supabase
      .from("profiles")
      .select("*")
      .in("user_id", Array.from(userIds));

    const convos: Conversation[] = [];
    userIds.forEach(userId => {
      const userMessages = messagesData.filter(
        msg => msg.sender_id === userId || msg.receiver_id === userId
      );
      const lastMsg = userMessages[0];
      const profile = profiles?.find(p => p.user_id === userId);
      const unread = userMessages.filter(
        msg => msg.receiver_id === user?.id && msg.sender_id === userId && !msg.read
      ).length;

      if (profile) {
        convos.push({
          user_id: userId,
          user_name: profile.name,
          user_avatar: profile.avatar_url,
          last_message: lastMsg?.content || "",
          last_message_time: lastMsg?.created_at || "",
          unread_count: unread,
        });
      }
    });

    setConversations(convos);
  };

  const fetchMessages = async (otherUserId: string) => {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .or(
        `and(sender_id.eq.${user?.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user?.id})`
      )
      .order("created_at", { ascending: true });

    setMessages(data || []);
  };

  const markMessagesAsRead = async (senderId: string) => {
    await supabase
      .from("messages")
      .update({ read: true })
      .eq("receiver_id", user?.id)
      .eq("sender_id", senderId)
      .eq("read", false);
    
    fetchConversations();
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    const messageContent = newMessage.trim();
    setNewMessage("");

    const { data, error } = await supabase.from("messages").insert({
      content: messageContent,
      sender_id: user?.id,
      receiver_id: selectedUser,
    }).select().single();

    if (error) {
      toast.error("Failed to send message");
      setNewMessage(messageContent);
      return;
    }

    setMessages(prev => [...prev, data]);
    fetchConversations();
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="min-h-screen pb-20 lg:pt-20 lg:pb-8 bg-background">
      <main className="container mx-auto px-4 pt-6 lg:pt-8 h-[calc(100vh-8rem)] lg:h-auto max-w-7xl">
        <div className="h-full">
          <div className="grid lg:grid-cols-[350px_1fr] gap-4 h-full lg:h-[calc(100vh-12rem)]">
            {/* Conversations List */}
            <Card className={`bg-card border-border ${selectedUser ? 'hidden lg:block' : 'flex flex-col'} h-full overflow-hidden`}>
              <div className="p-4 lg:p-5 border-b border-border flex-shrink-0">
                <h2 className="text-xl font-semibold">Messages</h2>
                <p className="text-sm text-muted-foreground mt-1">Your conversations</p>
              </div>
              <ScrollArea className="flex-1">
                {conversations.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-sm">No messages yet</p>
                    <p className="text-xs mt-2">Start connecting with people!</p>
                  </div>
                ) : (
                  <div className="p-2">
                    {conversations.map((convo) => (
                      <button
                        key={convo.user_id}
                        onClick={() => setSelectedUser(convo.user_id)}
                        className={`w-full p-3 lg:p-4 rounded-lg mb-2 text-left transition-all ${
                          selectedUser === convo.user_id
                            ? "bg-accent shadow-sm"
                            : "hover:bg-accent/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10 lg:w-12 lg:h-12">
                            <img
                              src={convo.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${convo.user_id}`}
                              alt={convo.user_name}
                              className="w-full h-full object-cover"
                            />
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h3 className="font-medium text-sm lg:text-base truncate">
                                {convo.user_name}
                              </h3>
                              {convo.unread_count > 0 && (
                                <span className="bg-primary text-primary-foreground text-xs font-medium px-2 py-0.5 rounded-full">
                                  {convo.unread_count}
                                </span>
                              )}
                            </div>
                            <p className="text-xs lg:text-sm text-muted-foreground truncate">
                              {convo.last_message}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </Card>

            {/* Chat Area */}
            <Card className={`bg-card border-border ${selectedUser ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'} h-full overflow-hidden`}>
              {selectedUser && selectedUserProfile ? (
                <>
                  <div className="p-4 lg:p-5 border-b border-border flex items-center gap-3 lg:gap-4 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="lg:hidden"
                      onClick={() => setSelectedUser(null)}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <Avatar className="w-10 h-10 lg:w-12 lg:h-12 cursor-pointer" onClick={() => navigate(`/profile/${selectedUser}`)}>
                      <img
                        src={selectedUserProfile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedUser}`}
                        alt={selectedUserProfile.name}
                        className="w-full h-full object-cover"
                      />
                    </Avatar>
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => navigate(`/profile/${selectedUser}`)}>
                      <h3 className="font-medium lg:text-lg truncate">{selectedUserProfile.name}</h3>
                      <p className="text-xs lg:text-sm text-muted-foreground truncate">
                        {selectedUserProfile.title || "Professional"}
                      </p>
                    </div>
                  </div>

                  <ScrollArea className="flex-1 p-4 lg:p-6">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`mb-4 flex ${
                          msg.sender_id === user?.id ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[70%] lg:max-w-[60%] rounded-lg p-3 lg:p-4 ${
                            msg.sender_id === user?.id
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <p className="text-sm lg:text-base">{msg.content}</p>
                          <p className={`text-xs mt-1 ${
                            msg.sender_id === user?.id
                              ? "text-primary-foreground/70"
                              : "text-muted-foreground"
                          }`}>
                            {formatTime(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </ScrollArea>

                  <div className="p-4 lg:p-5 border-t border-border">
                    <div className="flex gap-2 lg:gap-3">
                      <Input
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                        className="text-sm lg:text-base"
                      />
                      <Button onClick={handleSendMessage} size="default">
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8">
                  <MessageCircle className="w-16 h-16 lg:w-20 lg:h-20 mb-4 opacity-50" />
                  <p className="text-sm lg:text-base font-medium">Select a conversation to start chatting</p>
                  <p className="text-xs lg:text-sm mt-2 text-center">Choose from your existing conversations or start a new one</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Messages;
