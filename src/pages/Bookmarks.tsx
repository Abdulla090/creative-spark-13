import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookmarkX, Briefcase, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface BookmarkedProfile {
  id: string;
  bookmarked_user_id: string;
  profiles: {
    id: string;
    name: string;
    title: string;
    avatar_url: string;
    skills: string[];
    location: string;
  };
}

const Bookmarks = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [bookmarks, setBookmarks] = useState<BookmarkedProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookmarks();
  }, [user]);

  const fetchBookmarks = async () => {
    if (!user) return;

    setLoading(true);
    
    // First get bookmarks
    const { data: bookmarksData, error: bookmarksError } = await supabase
      .from("bookmarks")
      .select("id, bookmarked_user_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (bookmarksError) {
      console.error("Error fetching bookmarks:", bookmarksError);
      toast.error("Failed to load bookmarks");
      setLoading(false);
      return;
    }

    if (!bookmarksData || bookmarksData.length === 0) {
      setBookmarks([]);
      setLoading(false);
      return;
    }

    // Then get profiles for those bookmarks
    const userIds = bookmarksData.map(b => b.bookmarked_user_id);
    const { data: profilesData, error: profilesError } = await supabase
      .from("profiles")
      .select("user_id, name, title, avatar_url, skills, location")
      .in("user_id", userIds);

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError);
      toast.error("Failed to load profiles");
      setLoading(false);
      return;
    }

    // Combine bookmarks with profiles
    const combinedData = bookmarksData.map(bookmark => {
      const profile = profilesData?.find(p => p.user_id === bookmark.bookmarked_user_id);
      return {
        id: bookmark.id,
        bookmarked_user_id: bookmark.bookmarked_user_id,
        profiles: profile ? {
          id: profile.user_id,
          name: profile.name,
          title: profile.title,
          avatar_url: profile.avatar_url,
          skills: profile.skills,
          location: profile.location
        } : null
      };
    }).filter(b => b.profiles !== null);

    setBookmarks(combinedData as any);
    setLoading(false);
  };

  const handleRemoveBookmark = async (bookmarkId: string) => {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", bookmarkId);

    if (error) {
      toast.error("Failed to remove bookmark");
    } else {
      toast.success("Bookmark removed");
      fetchBookmarks();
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
          <h1 className="text-2xl lg:text-3xl font-bold mb-6 lg:mb-8">Saved Profiles</h1>

          {bookmarks.length === 0 ? (
            <Card className="p-12 lg:p-16 text-center">
              <p className="text-base lg:text-lg text-muted-foreground">No saved profiles yet</p>
              <p className="text-sm lg:text-base text-muted-foreground mt-2">
                Start bookmarking profiles you're interested in
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
              {bookmarks.map((bookmark) => {
                const profile = bookmark.profiles;
                return (
                  <Card key={bookmark.id} className="p-4 lg:p-6 hover-card hover:shadow-lg transition-all">
                    <div className="flex items-start gap-4">
                      <Avatar className="w-16 h-16 lg:w-20 lg:h-20">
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
                          {profile.location || "Remote"}
                        </p>

                        <div className="flex flex-wrap gap-2 mt-3">
                          {profile.skills?.slice(0, 3).map((skill) => (
                            <Badge key={skill} variant="secondary" className="text-xs lg:text-sm">
                              {skill}
                            </Badge>
                          ))}
                        </div>

                        <div className="flex gap-2 mt-4">
                          <Button
                            size="default"
                            onClick={() => navigate(`/profile/${profile.id}`)}
                          >
                            <Briefcase className="w-4 h-4 mr-2" />
                            View Profile
                          </Button>
                          <Button
                            size="default"
                            variant="outline"
                            onClick={() => handleRemoveBookmark(bookmark.id)}
                          >
                            <BookmarkX className="w-4 h-4 mr-2" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Bookmarks;
