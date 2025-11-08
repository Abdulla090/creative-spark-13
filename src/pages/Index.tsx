import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Loader2, Filter, ExternalLink, User, Heart, Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface Project {
  id: string;
  title: string;
  description: string;
  cover_image: string | null;
  image_url?: string | null;
  images?: string[] | null;
  tags: string[];
  user_id: string;
  project_url: string | null;
  created_at: string;
  profile?: {
    name: string;
    avatar_url: string;
    title: string;
  };
}

const Index = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [allTags, setAllTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [bookmarkedProjects, setBookmarkedProjects] = useState<Set<string>>(new Set());
  
  useOnlineStatus();

  useEffect(() => {
    fetchProjects();
    fetchAllTags();
    fetchBookmarks();
  }, [user, selectedTags]);

  const fetchAllTags = async () => {
    const { data } = await supabase
      .from("portfolio_projects")
      .select("tags");
    
    if (data) {
      const tagsSet = new Set<string>();
      data.forEach((project: any) => {
        if (project.tags) {
          project.tags.forEach((tag: string) => tagsSet.add(tag));
        }
      });
      setAllTags(Array.from(tagsSet).sort());
    }
  };

  const fetchBookmarks = async () => {
    // Bookmarks feature can be added later if needed
    setBookmarkedProjects(new Set());
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("portfolio_projects")
        .select("id, title, description, cover_image, image_url, images, tags, user_id, project_url, created_at")
        .neq("user_id", user?.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (selectedTags.length > 0) {
        query = query.overlaps("tags", selectedTags);
      }

      const { data: projectsData, error } = await query;

      if (error) throw error;

      // Fetch profiles for each project
      if (projectsData) {
        const userIds = [...new Set(projectsData.map(p => p.user_id))];
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, name, avatar_url, title")
          .in("user_id", userIds);

        const projectsWithProfiles = projectsData.map(project => {
          // Use cover_image first, fallback to image_url, then first image in images array
          const coverImage = project.cover_image || 
                           project.image_url || 
                           (project.images && project.images.length > 0 ? project.images[0] : null);
          
          return {
            ...project,
            cover_image: coverImage,
            profile: profilesData?.find(p => p.user_id === project.user_id)
          };
        });

        setProjects(projectsWithProfiles);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  const toggleTagFilter = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag)
        ? prev.filter((s) => s !== tag)
        : [...prev, tag]
    );
  };



  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 lg:pt-20 lg:pb-8 bg-background">
      <main className="container mx-auto px-4 pt-6 lg:pt-8 max-w-7xl">
        <div className="mb-6 lg:mb-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-4xl font-bold">Discover Projects</h1>
            <p className="text-sm lg:text-base text-muted-foreground mt-1 lg:mt-2">
              Explore amazing projects from talented creators
            </p>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="default" className="lg:min-w-[150px]">
                <Filter className="w-4 h-4 mr-2" />
                {selectedTags.length > 0 ? `${selectedTags.length} Filters` : "Filter by Tags"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 max-h-96 overflow-y-auto">
              <DropdownMenuLabel>Filter by Tags</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {allTags.length === 0 ? (
                <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                  No tags available
                </div>
              ) : (
                allTags.map((tag) => (
                  <DropdownMenuCheckboxItem
                    key={tag}
                    checked={selectedTags.includes(tag)}
                    onCheckedChange={() => toggleTagFilter(tag)}
                  >
                    {tag}
                  </DropdownMenuCheckboxItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-16 lg:py-24">
            <div className="bg-card border border-border rounded-2xl p-8 lg:p-12 max-w-md mx-auto">
              <div className="text-5xl lg:text-7xl mb-4">🎨</div>
              <p className="text-lg lg:text-2xl font-semibold mb-2">
                {selectedTags.length > 0 
                  ? "No projects match your filters" 
                  : "No projects yet"}
              </p>
              <p className="text-sm lg:text-base text-muted-foreground mb-4">
                {selectedTags.length > 0
                  ? "Try adjusting your tag filters to see more projects"
                  : "Check back later for amazing projects!"}
              </p>
              {selectedTags.length > 0 && (
                <Button onClick={() => setSelectedTags([])} variant="outline" size="lg">
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
            {projects.map((project) => (
              <Card 
                key={project.id} 
                className="group overflow-hidden hover:shadow-xl transition-all cursor-pointer flex flex-col"
                onClick={() => navigate(`/project/${project.id}`)}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-muted/30">
                  <img
                    src={project.cover_image || "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600"}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {project.project_url && (
                    <div className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <ExternalLink className="w-4 h-4" />
                    </div>
                  )}
                </div>
                
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="font-semibold text-base lg:text-lg mb-2 line-clamp-1 group-hover:text-primary transition-colors">
                    {project.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2 flex-1">
                    {project.description}
                  </p>
                  
                  {project.tags && project.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {project.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {project.tags.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{project.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                  
                  {project.profile && (
                    <div 
                      className="flex items-center gap-2 mt-auto pt-3 border-t"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/profile/${project.user_id}`);
                      }}
                    >
                      <Avatar className="w-6 h-6">
                        <img
                          src={project.profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${project.user_id}`}
                          alt={project.profile.name}
                          className="w-full h-full object-cover"
                        />
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate hover:text-primary transition-colors">
                          {project.profile.name}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
