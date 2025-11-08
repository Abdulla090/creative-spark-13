import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Project {
  id: string;
  title: string;
  description: string;
  project_url: string;
  cover_image: string;
  images: string[];
  tags: string[];
  user_id: string;
  created_at: string;
}

interface Profile {
  name: string;
  avatar_url: string;
  title: string;
}

const ProjectDetail = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>("");

  useEffect(() => {
    fetchProject();
  }, [projectId]);

  const fetchProject = async () => {
    try {
      const { data: projectData, error: projectError } = await supabase
        .from("portfolio_projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (projectError) throw projectError;

      setProject(projectData);
      setSelectedImage(projectData.cover_image || projectData.images?.[0] || projectData.image_url || "");

      const { data: profileData } = await supabase
        .from("profiles")
        .select("name, avatar_url, title")
        .eq("user_id", projectData.user_id)
        .single();

      setProfile(profileData);
    } catch (error) {
      console.error("Error fetching project:", error);
      toast.error("Failed to load project");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pb-20 md:pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen pb-20 md:pt-20">
        <main className="container mx-auto px-4 pt-6">
          <p className="text-center text-muted-foreground">Project not found</p>
        </main>
      </div>
    );
  }

  const allImages = [
    project.cover_image,
    ...(project.images || [])
  ].filter(Boolean);

  return (
    <div className="min-h-screen pb-20 lg:pt-20 lg:pb-8 bg-background">
      <main className="container mx-auto px-4 pt-6 lg:pt-8 max-w-6xl">
        <Button
          variant="ghost"
          size="default"
          onClick={() => navigate(-1)}
          className="mb-4 lg:mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <Card className="bg-card border-border overflow-hidden">
          {/* Main Image */}
          <div className="relative w-full bg-muted/50" style={{ minHeight: '400px', maxHeight: '600px' }}>
            <img
              src={selectedImage || "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800"}
              alt={project.title}
              className="w-full h-full object-contain"
              style={{ maxHeight: '600px' }}
            />
          </div>

          {/* Thumbnail Gallery */}
          {allImages.length > 1 && (
            <div className="p-4 border-b border-border">
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(img)}
                    className={`relative w-20 h-20 lg:w-24 lg:h-24 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all hover:scale-105 ${
                      selectedImage === img ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${project.title} ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Project Info */}
          <div className="p-6 lg:p-8 space-y-4 lg:space-y-6">
            <div>
              <h1 className="text-2xl lg:text-4xl font-bold mb-2 lg:mb-4">{project.title}</h1>
              <p className="text-base lg:text-lg text-muted-foreground leading-relaxed">{project.description}</p>
            </div>

            {project.tags && project.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 lg:gap-3">
                {project.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-sm lg:text-base py-1 lg:py-2 px-3 lg:px-4">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {project.project_url && (
              <Button
                onClick={() => {
                  let url = project.project_url;
                  // Add https:// if no protocol is specified
                  if (!url.startsWith('http://') && !url.startsWith('https://')) {
                    url = 'https://' + url;
                  }
                  window.open(url, "_blank", "noopener,noreferrer");
                }}
                className="w-full"
                size="lg"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Visit Project
              </Button>
            )}

            {/* Creator Info */}
            {profile && (
              <div className="pt-4 lg:pt-6 border-t border-border">
                <p className="text-sm lg:text-base text-muted-foreground mb-3">Created by</p>
                <button
                  onClick={() => navigate(`/profile/${project.user_id}`)}
                  className="flex items-center gap-3 lg:gap-4 p-3 lg:p-4 rounded-lg hover:bg-accent transition-all hover:shadow-md w-full text-left"
                >
                  <img
                    src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${project.user_id}`}
                    alt={profile.name}
                    className="w-12 h-12 lg:w-16 lg:h-16 rounded-full object-cover ring-2 ring-primary/10"
                  />
                  <div>
                    <p className="font-medium text-base lg:text-lg">{profile.name}</p>
                    <p className="text-sm lg:text-base text-muted-foreground">{profile.title}</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
};

export default ProjectDetail;
