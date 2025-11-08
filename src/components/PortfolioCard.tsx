import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X, Heart, Briefcase, Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "sonner";

interface PortfolioCardProps {
  name: string;
  title: string;
  bio: string;
  skills: string[];
  image: string;
  projects?: number;
  location?: string;
  userId: string;
  onSwipe: (direction: "left" | "right") => void;
}

const PortfolioCard = ({
  name,
  title,
  bio,
  skills,
  image,
  location = "Remote",
  userId,
  onSwipe,
}: PortfolioCardProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    checkBookmark();
  }, [userId, user]);

  const checkBookmark = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("user_id", user.id)
      .eq("bookmarked_user_id", userId)
      .maybeSingle();
    setIsBookmarked(!!data);
  };

  const handleBookmark = async () => {
    if (!user) return;

    if (isBookmarked) {
      const { error } = await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("bookmarked_user_id", userId);
      
      if (!error) {
        setIsBookmarked(false);
        toast.success("Bookmark removed");
      }
    } else {
      const { error } = await supabase
        .from("bookmarks")
        .insert({
          user_id: user.id,
          bookmarked_user_id: userId,
        });
      
      if (!error) {
        setIsBookmarked(true);
        toast.success("Profile bookmarked!");
      }
    }
  };

  const handleSkip = () => {
    onSwipe("left");
  };

  const handleHire = async () => {
    // Check if connection already exists
    const { data: existing } = await supabase
      .from("connections")
      .select("*")
      .or(`and(requester_id.eq.${user?.id},receiver_id.eq.${userId}),and(requester_id.eq.${userId},receiver_id.eq.${user?.id})`)
      .maybeSingle();

    if (existing) {
      return;
    }

    const { error } = await supabase.from("connections").insert({
      requester_id: user?.id,
      receiver_id: userId,
      status: "pending",
    });

    if (!error) {
      // Send automatic message
      await supabase.from("messages").insert({
        sender_id: user?.id,
        receiver_id: userId,
        content: `Hi! I'm interested in hiring you. Let's discuss your availability and rates.`,
      });
      toast.success("Hire request sent!");
    }
  };

  return (
    <div className="w-full flex flex-col py-2">
      <div className="relative select-none flex flex-col animate-fade-in">
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
          {/* Image - responsive height */}
          <div className="relative h-48 lg:h-64 overflow-hidden bg-muted/30">
            <img
              src={image}
              alt={name}
              className="w-full h-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
          </div>

          {/* Content - responsive spacing */}
          <div className="p-4 lg:p-6 space-y-2 lg:space-y-3">
            <div>
              <h3 className="text-lg lg:text-xl font-bold mb-1 line-clamp-1">{name}</h3>
              <p className="text-sm lg:text-base text-muted-foreground line-clamp-1">{title}</p>
              <p className="text-sm text-muted-foreground">{location}</p>
            </div>

            <p className="text-sm lg:text-base text-muted-foreground line-clamp-3 leading-relaxed">{bio}</p>

            <div className="flex flex-wrap gap-2">
              {skills.slice(0, 6).map((skill) => (
                <Badge key={skill} variant="secondary" className="text-xs lg:text-sm py-1 px-2 lg:px-3">
                  {skill}
                </Badge>
              ))}
              {skills.length > 6 && (
                <Badge variant="secondary" className="text-xs lg:text-sm py-1 px-2 lg:px-3">
                  +{skills.length - 6} more
                </Badge>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <Button 
                variant="outline" 
                size="default"
                className="flex-1"
                onClick={() => navigate(`/profile/${userId}`)}
              >
                <Briefcase className="w-4 h-4 mr-2" />
                View Portfolio
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={handleBookmark}
              >
                {isBookmarked ? (
                  <BookmarkCheck className="w-4 h-4" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Action Buttons - responsive size */}
        <div className="flex gap-3 lg:gap-4 mt-4">
          <Button
            size="lg"
            variant="outline"
            className="flex-1 h-12 lg:h-14"
            onClick={handleSkip}
          >
            <X className="w-5 h-5 mr-2" />
            Skip
          </Button>
          <Button
            size="lg"
            className="flex-1 h-12 lg:h-14"
            onClick={async () => {
              await handleHire();
              onSwipe("right");
            }}
          >
            <Heart className="w-5 h-5 mr-2" />
            Connect
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PortfolioCard;
