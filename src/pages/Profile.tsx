import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Edit, LogOut, ArrowLeft, MessageCircle, Briefcase, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";

const Profile = () => {
  const { userId } = useParams();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isOwnProfile = !userId || userId === user?.id;
  
  const [profile, setProfile] = useState<any>(null);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isProjectOpen, setIsProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({
    title: "",
    description: "",
    tags: "",
    project_url: "",
  });
  const [projectImages, setProjectImages] = useState<File[]>([]);
  const [projectImagePreviews, setProjectImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    title: "",
    bio: "",
    location: "",
    skills: "",
    work_style: "",
    availability: "",
    hourly_rate: "",
    is_available_for_hire: true,
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchProfile(), fetchPortfolio()]);
      setLoading(false);
    };
    loadData();
  }, [userId, user]);

  const fetchProfile = async () => {
    const targetUserId = userId || user?.id;
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", targetUserId)
      .single();

    if (error) {
      console.error("Error fetching profile:", error);
      return;
    }

    setProfile(data);
    if (isOwnProfile) {
      setEditForm({
        name: data.name || "",
        title: data.title || "",
        bio: data.bio || "",
        location: data.location || "",
        skills: (data.skills || []).join(", "),
        work_style: (data as any).work_style || "",
        availability: (data as any).availability || "",
        hourly_rate: (data as any).hourly_rate?.toString() || "",
        is_available_for_hire: (data as any).is_available_for_hire ?? true,
      });
      setAvatarPreview(data.avatar_url || "");
    }
  };

  const fetchPortfolio = async () => {
    const targetUserId = userId || user?.id;
    const { data, error } = await supabase
      .from("portfolio_projects")
      .select("*")
      .eq("user_id", targetUserId);

    if (error) {
      console.error("Error fetching portfolio:", error);
      return;
    }

    setPortfolio(data || []);
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateProfile = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const skills = editForm.skills.split(",").map(s => s.trim()).filter(s => s);
    
    let avatarUrl = profile?.avatar_url;

    // Upload avatar if changed
    if (avatarFile) {
      const fileExt = avatarFile.name.split('.').pop();
      const fileName = `${user?.id}/avatar.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(fileName, avatarFile, { upsert: true });

      if (uploadError) {
        toast.error("Failed to upload avatar");
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('post-images')
        .getPublicUrl(fileName);
      
      avatarUrl = publicUrl;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        name: editForm.name,
        title: editForm.title,
        bio: editForm.bio,
        location: editForm.location,
        skills: skills,
        avatar_url: avatarUrl,
        work_style: editForm.work_style || null,
        availability: editForm.availability || null,
        hourly_rate: editForm.hourly_rate ? parseFloat(editForm.hourly_rate) : null,
        is_available_for_hire: editForm.is_available_for_hire,
      })
      .eq("user_id", user?.id);

    if (error) {
      toast.error("Failed to update profile");
      return;
    }

    toast.success("Profile updated!");
    setIsEditOpen(false);
    setAvatarFile(null);
    fetchProfile();
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter(file => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large. Max 5MB per image.`);
        return false;
      }
      return true;
    });

    if (projectImages.length + validFiles.length > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }

    setProjectImages(prev => [...prev, ...validFiles]);

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProjectImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = (index: number) => {
    setProjectImages(prev => prev.filter((_, i) => i !== index));
    setProjectImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateProject = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (!projectForm.title.trim()) {
      toast.error("Please add a project title");
      return;
    }

    const uploadedImageUrls: string[] = [];
    let coverImage: string | null = null;

    // Upload all images
    if (projectImages.length > 0) {
      for (let i = 0; i < projectImages.length; i++) {
        const file = projectImages[i];
        const fileExt = file.name.split('.').pop();
        const fileName = `${user?.id}/${Date.now()}-${i}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('post-images')
          .upload(fileName, file);

        if (uploadError) {
          toast.error(`Failed to upload image ${i + 1}`);
          continue;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('post-images')
          .getPublicUrl(fileName);
        
        uploadedImageUrls.push(publicUrl);
        if (i === 0) coverImage = publicUrl; // First image is the cover
      }
    }

    const tags = projectForm.tags.split(",").map(t => t.trim()).filter(t => t);

    const { error } = await supabase.from("portfolio_projects").insert({
      user_id: user?.id,
      title: projectForm.title,
      description: projectForm.description,
      tags: tags,
      project_url: projectForm.project_url,
      cover_image: coverImage,
      images: uploadedImageUrls,
    });

    if (error) {
      toast.error("Failed to create project");
      return;
    }

    toast.success("Project added to portfolio!");
    setIsProjectOpen(false);
    setProjectForm({ title: "", description: "", tags: "", project_url: "" });
    setProjectImages([]);
    setProjectImagePreviews([]);
    fetchPortfolio();
  };

  const handleSendMessage = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (!userId) return;

    const { error } = await supabase.from("messages").insert({
      sender_id: user?.id,
      receiver_id: userId,
      content: "Hi! I'd like to connect with you.",
    });

    if (error) {
      toast.error("Failed to send message");
      return;
    }

    toast.success("Message sent!");
    navigate("/messages");
  };

  const handleHire = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (!userId) return;

    // Check if connection already exists
    const { data: existing } = await supabase
      .from("connections")
      .select("*")
      .or(`and(requester_id.eq.${user?.id},receiver_id.eq.${userId}),and(requester_id.eq.${userId},receiver_id.eq.${user?.id})`)
      .single();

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
      toast.error("Failed to send hire request");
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

  if (loading) {
    return (
      <div className="min-h-screen pb-20 md:pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen pb-20 md:pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 lg:pt-20 lg:pb-8 bg-background">
      <main className="container mx-auto px-4 pt-6 lg:pt-8 max-w-7xl">
        <div className="max-w-4xl mx-auto">
          {!isOwnProfile && (
            <Button 
              variant="ghost" 
              className="mb-4 lg:mb-6"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}

          {/* Profile Header */}
          <Card className="bg-card border-border p-6 lg:p-8 mb-4 lg:mb-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-6 mb-4 lg:mb-6">
              <div className="relative">
                <img
                  src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.user_id}`}
                  alt={profile.name}
                  className="w-20 h-20 lg:w-32 lg:h-32 rounded-full object-cover ring-4 ring-primary/10"
                />
                {isOwnProfile && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full p-0"
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                )}
                <input
                  type="file"
                  ref={avatarInputRef}
                  onChange={handleAvatarSelect}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h1 className="text-2xl lg:text-3xl font-bold">{profile.name}</h1>
                    <p className="text-base lg:text-lg text-muted-foreground mt-1">{profile.title || "Professional"}</p>
                    {profile.location && (
                      <p className="text-sm lg:text-base text-muted-foreground mt-2 flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {profile.location}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm lg:text-base mb-4 lg:mb-6 leading-relaxed">{profile.bio || "No bio yet."}</p>

            {/* Work Info */}
            {((profile as any).work_style || (profile as any).availability || (profile as any).hourly_rate) && (
              <div className="flex flex-wrap gap-2 mb-4">
                {(profile as any).work_style && (
                  <Badge variant="outline" className="capitalize">
                    {(profile as any).work_style.replace('_', ' ')}
                  </Badge>
                )}
                {(profile as any).availability && (
                  <Badge variant="outline">
                    {(profile as any).availability}
                  </Badge>
                )}
                {(profile as any).hourly_rate && (
                  <Badge variant="outline">
                    ${(profile as any).hourly_rate}/hr
                  </Badge>
                )}
                {(profile as any).is_available_for_hire && (
                  <Badge variant="default">
                    Available for Hire
                  </Badge>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col lg:flex-row gap-2 lg:gap-3">
              {!isOwnProfile ? (
                <>
                  <Button className="flex-1" size="lg" type="button" onClick={handleSendMessage}>
                    <MessageSquare className="w-5 h-5 mr-2" />
                    Message
                  </Button>
                  <Button variant="outline" className="flex-1" size="lg" type="button" onClick={handleHire}>
                    <Briefcase className="w-4 h-4 mr-2" />
                    Hire
                  </Button>
                </>
              ) : (
                <>
                  <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex-1" size="lg">
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Profile
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Edit Profile</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Profile Picture</label>
                          <div className="mt-2 flex items-center gap-4">
                            <img
                              src={avatarPreview || profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id}`}
                              alt="Avatar"
                              className="w-20 h-20 rounded-full object-cover"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => avatarInputRef.current?.click()}
                            >
                              <Upload className="w-4 h-4 mr-2" />
                              Change
                            </Button>
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Name</label>
                          <Input
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Title</label>
                          <Input
                            value={editForm.title}
                            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Bio</label>
                          <Textarea
                            value={editForm.bio}
                            onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                            rows={3}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Location</label>
                          <Input
                            value={editForm.location}
                            onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Skills (comma separated)</label>
                          <Input
                            value={editForm.skills}
                            onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Work Style</label>
                          <Select
                            value={editForm.work_style}
                            onValueChange={(value) => setEditForm({ ...editForm, work_style: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select work style" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="remote">Remote</SelectItem>
                              <SelectItem value="freelance">Freelance</SelectItem>
                              <SelectItem value="project">By Project</SelectItem>
                              <SelectItem value="hourly">By Hours</SelectItem>
                              <SelectItem value="fulltime">Full Time</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Availability</label>
                          <Input
                            value={editForm.availability}
                            onChange={(e) => setEditForm({ ...editForm, availability: e.target.value })}
                            placeholder="e.g., Full-time, Part-time, Weekends"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Hourly Rate ($)</label>
                          <Input
                            type="number"
                            value={editForm.hourly_rate}
                            onChange={(e) => setEditForm({ ...editForm, hourly_rate: e.target.value })}
                            placeholder="50"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="available"
                            checked={editForm.is_available_for_hire}
                            onChange={(e) => setEditForm({ ...editForm, is_available_for_hire: e.target.checked })}
                            className="w-4 h-4"
                          />
                          <label htmlFor="available" className="text-sm font-medium">
                            Available for Hire
                          </label>
                        </div>
                        <Button type="button" onClick={handleUpdateProfile} className="w-full">
                          Save Changes
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button variant="outline" size="lg" type="button" onClick={signOut}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </>
              )}
            </div>
          </Card>

          {/* Skills */}
          <Card className="bg-card border-border p-6 lg:p-8 mb-4 lg:mb-6">
            <div className="flex items-center justify-between mb-4 lg:mb-6">
              <h2 className="text-xl lg:text-2xl font-semibold">Skills</h2>
            </div>
            <div className="flex flex-wrap gap-2 lg:gap-3">
              {(profile.skills || []).length > 0 ? (
                profile.skills.map((skill: string, i: number) => (
                  <Badge key={i} variant="secondary" className="text-sm lg:text-base py-1 lg:py-2 px-3 lg:px-4">
                    {skill}
                  </Badge>
                ))
              ) : (
                <p className="text-sm lg:text-base text-muted-foreground">No skills added yet</p>
              )}
            </div>
          </Card>

          {/* Portfolio Projects */}
          <Card className="bg-card border-border p-6 lg:p-8">
            <div className="flex items-center justify-between mb-4 lg:mb-6">
              <h2 className="text-xl lg:text-2xl font-semibold">Portfolio</h2>
              {isOwnProfile && (
                <Dialog open={isProjectOpen} onOpenChange={setIsProjectOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Project
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Add Portfolio Project</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium">Title *</label>
                        <Input
                          value={projectForm.title}
                          onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                          placeholder="Project name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Description</label>
                        <Textarea
                          value={projectForm.description}
                          onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                          placeholder="What did you build?"
                          rows={3}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Project URL</label>
                        <Input
                          value={projectForm.project_url}
                          onChange={(e) => setProjectForm({ ...projectForm, project_url: e.target.value })}
                          placeholder="https://example.com"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Tags (comma separated)</label>
                        <Input
                          value={projectForm.tags}
                          onChange={(e) => setProjectForm({ ...projectForm, tags: e.target.value })}
                          placeholder="React, TypeScript, TailwindCSS"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Project Images (Max 5)</label>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageSelect}
                          accept="image/*"
                          multiple
                          className="hidden"
                        />
                        {projectImagePreviews.length > 0 ? (
                          <div className="space-y-2 mt-2">
                            <div className="grid grid-cols-2 gap-2">
                              {projectImagePreviews.map((preview, idx) => (
                                <div key={idx} className="relative">
                                  <img src={preview} alt={`Preview ${idx + 1}`} className="w-full h-32 object-cover rounded-lg" />
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="absolute top-1 right-1 h-6 w-6 p-0"
                                    onClick={() => handleRemoveImage(idx)}
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                  {idx === 0 && (
                                    <Badge className="absolute bottom-1 left-1 text-xs">Cover</Badge>
                                  )}
                                </div>
                              ))}
                            </div>
                            {projectImages.length < 5 && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                onClick={() => fileInputRef.current?.click()}
                              >
                                <Plus className="w-3 h-3 mr-2" />
                                Add More
                              </Button>
                            )}
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full mt-2"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Upload Images
                          </Button>
                        )}
                      </div>
                      <Button type="button" onClick={handleCreateProject} className="w-full">
                        Add Project
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
            {portfolio.length === 0 ? (
              <div className="text-center py-12 lg:py-16 text-muted-foreground">
                <Briefcase className="w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-4 opacity-50" />
                <p className="text-sm lg:text-base mb-4">No projects yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                {portfolio.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => navigate(`/project/${project.id}`)}
                    className="p-4 lg:p-5 border rounded-lg hover:bg-accent hover:shadow-lg transition-all text-left w-full"
                  >
                    {(project.cover_image || project.image_url) && (
                      <img 
                        src={project.cover_image || project.image_url} 
                        alt={project.title} 
                        className="w-full h-40 lg:h-48 object-cover rounded-lg mb-3 lg:mb-4" 
                      />
                    )}
                    <h3 className="font-semibold text-base lg:text-lg mb-1 lg:mb-2">{project.title}</h3>
                    <p className="text-sm lg:text-base text-muted-foreground mb-2 lg:mb-3 line-clamp-2">{project.description}</p>
                    {project.tags && project.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 lg:gap-2">
                        {project.tags.slice(0, 3).map((tag: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs lg:text-sm">
                            {tag}
                          </Badge>
                        ))}
                        {project.tags.length > 3 && (
                          <Badge variant="outline" className="text-xs lg:text-sm">
                            +{project.tags.length - 3} more
                          </Badge>
                        )}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Profile;
