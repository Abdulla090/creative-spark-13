import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Heart, MessageSquare, Send, User, Plus, Image as ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { formatDistanceToNow } from "date-fns";

interface Post {
  id: string;
  content: string;
  tags: string[];
  image_url: string | null;
  created_at: string;
  user_id: string;
  profile: {
    name: string;
    title: string | null;
    avatar_url: string | null;
  } | null;
  likes: { id: string; user_id: string }[];
  comments: { id: string; content: string; user_id: string; profile: { name: string } | null }[];
}

const Feed = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentTexts, setCommentTexts] = useState<{ [key: string]: string }>({});
  const [showComments, setShowComments] = useState<{ [key: string]: boolean }>({});
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostTags, setNewPostTags] = useState("");
  const [newPostImage, setNewPostImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    const { data: postsData, error } = await supabase
      .from("posts")
      .select("*, likes(id, user_id), comments(id, content, user_id)")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching posts:", error);
      return;
    }

    // Fetch profiles and comments with profiles
    const postsWithProfiles = await Promise.all(
      (postsData || []).map(async (post) => {
        const { data: profile } = await supabase
          .from("profiles")
          .select("name, title, avatar_url")
          .eq("user_id", post.user_id)
          .single();

        const commentsWithProfiles = await Promise.all(
          post.comments.map(async (comment: any) => {
            const { data: commentProfile } = await supabase
              .from("profiles")
              .select("name")
              .eq("user_id", comment.user_id)
              .single();
            return { ...comment, profile: commentProfile };
          })
        );

        return { ...post, profile, comments: commentsWithProfiles };
      })
    );

    setPosts(postsWithProfiles as any);
    setLoading(false);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewPostImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setNewPostImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return;

    setUploading(true);
    let imageUrl = null;

    // Upload image if exists
    if (newPostImage) {
      const fileExt = newPostImage.name.split(".").pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(fileName, newPostImage);

      if (uploadError) {
        toast.error("Failed to upload image");
        setUploading(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("post-images")
        .getPublicUrl(fileName);
      
      imageUrl = publicUrl;
    }

    const tags = newPostTags.split(",").map(t => t.trim()).filter(t => t);
    
    const { error } = await supabase.from("posts").insert({
      user_id: user?.id,
      content: newPostContent,
      tags: tags,
      image_url: imageUrl,
    });

    if (error) {
      toast.error("Failed to create post");
      setUploading(false);
      return;
    }

    toast.success("Post created!");
    setNewPostContent("");
    setNewPostTags("");
    setNewPostImage(null);
    setImagePreview(null);
    setUploading(false);
    setIsDialogOpen(false);
    fetchPosts();
  };

  const handleLike = async (postId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const post = posts.find(p => p.id === postId);
    const isLiked = post?.likes.some(l => l.user_id === user?.id);

    if (isLiked) {
      const like = post.likes.find(l => l.user_id === user?.id);
      await supabase.from("likes").delete().eq("id", like?.id);
    } else {
      await supabase.from("likes").insert({ post_id: postId, user_id: user?.id });
    }
    fetchPosts();
  };

  const handleComment = async (postId: string, e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const commentText = commentTexts[postId]?.trim();
    if (!commentText) return;

    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      user_id: user?.id,
      content: commentText,
    });

    if (error) {
      toast.error("Failed to add comment");
      return;
    }

    setCommentTexts({ ...commentTexts, [postId]: "" });
    toast.success("Comment added!");
    fetchPosts();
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
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6 lg:mb-8">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold mb-1">Feed</h1>
              <p className="text-sm lg:text-base text-muted-foreground">Discover opportunities and connect with talent</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="default" className="rounded-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Post
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg lg:max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-xl">Create a New Post</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Textarea
                    placeholder="What are you looking for? Share opportunities, projects, or connect with professionals..."
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    rows={5}
                    className="resize-none"
                  />
                  
                  {imagePreview && (
                    <div className="relative">
                      <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={handleRemoveImage}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1"
                    >
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Add Image
                    </Button>
                    <Input
                      placeholder="Tags (comma separated)"
                      value={newPostTags}
                      onChange={(e) => setNewPostTags(e.target.value)}
                      className="flex-1"
                    />
                  </div>

                  <Button onClick={handleCreatePost} className="w-full" disabled={uploading}>
                    {uploading ? "Posting..." : "Create Post"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-6">
            {posts.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">No posts yet. Be the first to share!</p>
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Post
                </Button>
              </Card>
            ) : (
              posts.map((post) => {
                const isLiked = post.likes.some(l => l.user_id === user?.id);
                return (
                  <Card key={post.id} className="overflow-hidden transition-all hover:shadow-lg">
                    <div className="p-4 lg:p-6">
                      <div 
                        className="flex items-start gap-3 lg:gap-4 mb-3 lg:mb-4 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => navigate(`/profile/${post.user_id}`)}
                      >
                        <img
                          src={post.profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.user_id}`}
                          alt={post.profile?.name || "User"}
                          className="w-12 h-12 lg:w-14 lg:h-14 rounded-full object-cover ring-2 ring-primary/20"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold lg:text-lg truncate">{post.profile?.name || "Unknown User"}</h3>
                          <p className="text-sm lg:text-base text-muted-foreground truncate">{post.profile?.title || "Professional"}</p>
                          <p className="text-xs lg:text-sm text-muted-foreground">{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</p>
                        </div>
                      </div>

                      <p className="text-sm lg:text-base mb-3 lg:mb-4 leading-relaxed whitespace-pre-wrap">{post.content}</p>

                      {post.image_url && (
                        <img 
                          src={post.image_url} 
                          alt="Post" 
                          className="w-full rounded-lg mb-3 lg:mb-4 max-h-96 lg:max-h-[500px] object-contain bg-muted/30 cursor-pointer hover:opacity-95 transition-opacity"
                          onClick={() => window.open(post.image_url, "_blank")}
                        />
                      )}

                      {post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {post.tags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1 pt-3 border-t">
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          className={`gap-2 ${isLiked ? "text-red-500 hover:text-red-600" : ""}`}
                          onClick={(e) => handleLike(post.id, e)}
                        >
                          <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
                          <span className="text-xs">{post.likes.length}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          className="gap-2"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowComments({ ...showComments, [post.id]: !showComments[post.id] });
                          }}
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span className="text-xs">{post.comments.length}</span>
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          type="button"
                          className="ml-auto gap-2"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigate(`/profile/${post.user_id}`);
                          }}
                        >
                          <User className="w-4 h-4" />
                          <span className="text-xs">View Profile</span>
                        </Button>
                      </div>

                      {showComments[post.id] && (
                        <div className="mt-4 pt-4 border-t space-y-3">
                          {post.comments.map((comment) => (
                            <div key={comment.id} className="flex gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex-shrink-0 flex items-center justify-center">
                                <User className="w-4 h-4 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0 bg-muted/50 rounded-lg p-2">
                                <p className="font-semibold text-xs">{comment.profile?.name || "Unknown"}</p>
                                <p className="text-sm mt-1">{comment.content}</p>
                              </div>
                            </div>
                          ))}
                          
                          <div className="flex gap-2 pt-2">
                            <Input
                              placeholder="Add a comment..."
                              value={commentTexts[post.id] || ""}
                              onChange={(e) => setCommentTexts({ ...commentTexts, [post.id]: e.target.value })}
                              onKeyPress={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleComment(post.id, e);
                                }
                              }}
                              className="text-sm"
                            />
                            <Button
                              size="sm"
                              type="button"
                              onClick={(e) => handleComment(post.id, e)}
                              disabled={!commentTexts[post.id]?.trim()}
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Feed;
