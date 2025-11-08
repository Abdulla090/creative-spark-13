import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserPlus, Eye, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";

interface Profile {
  id: string;
  name: string;
  title: string | null;
  avatar_url: string | null;
  skills: string[];
}

const Network = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchProfiles();
  }, [user]);

  const fetchProfiles = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .neq("user_id", user?.id)
      .limit(12);

    if (error) {
      console.error("Error fetching profiles:", error);
      setLoading(false);
      return;
    }
    setProfiles(data || []);
    setLoading(false);
  };

  const handleConnect = async (userId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    // Check if connection already exists
    const { data: existing } = await supabase
      .from("connections")
      .select("*")
      .or(`and(requester_id.eq.${user?.id},receiver_id.eq.${userId}),and(requester_id.eq.${userId},receiver_id.eq.${user?.id})`)
      .maybeSingle();

    if (existing) {
      toast.info("Connection request already exists");
      return;
    }

    const { error } = await supabase.from("connections").insert({
      requester_id: user?.id,
      receiver_id: userId,
      status: "pending",
    });

    if (error) {
      toast.error("Failed to send connection request");
      return;
    }

    // Send automatic message
    await supabase.from("messages").insert({
      sender_id: user?.id,
      receiver_id: userId,
      content: `Hi! I'm interested in hiring you. Let's discuss your availability and rates.`,
    });

    toast.success("Hire request sent!");
  };

  const handleViewProfile = (userId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    navigate(`/profile/${userId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen pb-20 md:pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 lg:pt-20 lg:pb-8 bg-background">
      <main className="container mx-auto px-4 pt-6 lg:pt-8 max-w-7xl">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6 lg:mb-8">
            <h1 className="text-2xl lg:text-3xl font-bold mb-1 lg:mb-2">Network</h1>
            <p className="text-sm lg:text-base text-muted-foreground">
              Connect with talented professionals in your industry
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            {profiles.map((profile) => (
              <Card key={profile.id} className="bg-card border-border overflow-hidden hover:shadow-lg transition-all flex flex-col">
                <div className="p-4 lg:p-5 flex flex-col flex-1">
                  <div className="flex items-start gap-3 lg:gap-4 mb-3 lg:mb-4">
                    <img
                      src={profile.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80"}
                      alt={profile.name}
                      className="w-12 h-12 lg:w-14 lg:h-14 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm lg:text-base truncate">{profile.name}</h3>
                      <p className="text-xs lg:text-sm text-muted-foreground truncate">{profile.title || "Professional"}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3 lg:mb-4 min-h-[28px]">
                    {(profile.skills || []).slice(0, 3).map((skill, i) => (
                      <Badge key={i} variant="secondary" className="text-xs lg:text-sm">
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex gap-2 mt-auto">
                    <Button
                      variant="default"
                      size="default"
                      type="button"
                      className="flex-1"
                      onClick={(e) => handleConnect(profile.id, e)}
                    >
                      <Briefcase className="w-4 h-4 mr-2" />
                      Hire
                    </Button>
                    <Button
                      variant="outline"
                      size="default"
                      type="button"
                      onClick={(e) => handleViewProfile(profile.id, e)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Network;
