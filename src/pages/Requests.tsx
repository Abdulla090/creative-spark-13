import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, X, Loader2, Clock } from "lucide-react";
import { toast } from "sonner";

interface Connection {
  id: string;
  status: string;
  created_at: string;
  requester: {
    id: string;
    name: string;
    title: string;
    avatar_url: string;
  };
  receiver: {
    id: string;
    name: string;
    title: string;
    avatar_url: string;
  };
}

const Requests = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [incoming, setIncoming] = useState<Connection[]>([]);
  const [outgoing, setOutgoing] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, [user]);

  const fetchRequests = async () => {
    if (!user) return;

    setLoading(true);
    
    // Fetch incoming requests
    const { data: incomingData } = await supabase
      .from("connections")
      .select(`
        id,
        status,
        created_at,
        requester:requester_id (
          id,
          name,
          title,
          avatar_url
        )
      `)
      .eq("receiver_id", user.id)
      .eq("status", "pending");

    // Fetch outgoing requests
    const { data: outgoingData } = await supabase
      .from("connections")
      .select(`
        id,
        status,
        created_at,
        receiver:receiver_id (
          id,
          name,
          title,
          avatar_url
        )
      `)
      .eq("requester_id", user.id)
      .eq("status", "pending");

    setIncoming(incomingData as any || []);
    setOutgoing(outgoingData as any || []);
    setLoading(false);
  };

  const handleAccept = async (connectionId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const { error } = await supabase
      .from("connections")
      .update({ status: "accepted" })
      .eq("id", connectionId);

    if (error) {
      toast.error("Failed to accept request");
    } else {
      toast.success("Connection accepted!");
      fetchRequests();
    }
  };

  const handleReject = async (connectionId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const { error } = await supabase
      .from("connections")
      .update({ status: "rejected" })
      .eq("id", connectionId);

    if (error) {
      toast.error("Failed to reject request");
    } else {
      toast.success("Request rejected");
      fetchRequests();
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 lg:pt-16 lg:pb-0 bg-background">
      <main className="container mx-auto px-4 py-6 lg:py-8 max-w-7xl">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl lg:text-3xl font-bold mb-6 lg:mb-8">Connection Requests</h1>

          <Tabs defaultValue="incoming">
            <TabsList className="w-full mb-6 lg:mb-8">
              <TabsTrigger value="incoming" className="flex-1 text-sm lg:text-base">
                Incoming ({incoming.length})
              </TabsTrigger>
              <TabsTrigger value="outgoing" className="flex-1 text-sm lg:text-base">
                Outgoing ({outgoing.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="incoming">
              {incoming.length === 0 ? (
                <Card className="p-12 lg:p-16 text-center">
                  <Clock className="w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-base lg:text-lg text-muted-foreground">No pending requests</p>
                </Card>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                  {incoming.map((connection) => {
                    const profile = connection.requester;
                    return (
                      <Card key={connection.id} className="p-4 lg:p-6 hover:shadow-lg transition-all">
                        <div className="flex items-start gap-4">
                          <Avatar className="w-16 h-16 lg:w-20 lg:h-20 cursor-pointer" onClick={() => navigate(`/profile/${profile.id}`)}>
                            <AvatarImage src={profile.avatar_url} />
                            <AvatarFallback>
                              {profile.name?.charAt(0) || "U"}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-base lg:text-lg">{profile.name}</h3>
                            <p className="text-sm lg:text-base text-muted-foreground">
                              {profile.title}
                            </p>
                            <p className="text-xs lg:text-sm text-muted-foreground mt-1">
                              Wants to connect with you
                            </p>

                            <div className="flex gap-2 mt-4">
                              <Button
                                size="default"
                                type="button"
                                onClick={(e) => handleAccept(connection.id, e)}
                              >
                                <Check className="w-4 h-4 mr-2" />
                                Accept
                              </Button>
                              <Button
                                size="default"
                                variant="outline"
                                type="button"
                                onClick={(e) => handleReject(connection.id, e)}
                              >
                                <X className="w-4 h-4 mr-2" />
                                Decline
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="outgoing">
              {outgoing.length === 0 ? (
                <Card className="p-12 lg:p-16 text-center">
                  <Clock className="w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-base lg:text-lg text-muted-foreground">No pending requests</p>
                </Card>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                  {outgoing.map((connection) => {
                    const profile = connection.receiver;
                    return (
                      <Card key={connection.id} className="p-4 lg:p-6 hover:shadow-lg transition-all">
                        <div className="flex items-start gap-4">
                          <Avatar className="w-16 h-16 lg:w-20 lg:h-20 cursor-pointer" onClick={() => navigate(`/profile/${profile.id}`)}>
                            <AvatarImage src={profile.avatar_url} />
                            <AvatarFallback>
                              {profile.name?.charAt(0) || "U"}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-base lg:text-lg">{profile.name}</h3>
                            <p className="text-sm lg:text-base text-muted-foreground">
                              {profile.title}
                            </p>
                            <p className="text-xs lg:text-sm text-muted-foreground mt-1">
                              <Clock className="w-3 h-3 lg:w-4 lg:h-4 inline mr-1" />
                              Pending response
                            </p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Requests;
