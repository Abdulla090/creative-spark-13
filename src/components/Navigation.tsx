import { Heart, MessageSquare, User, Home, Mail, Bookmark, UserCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/NotificationBell";

const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      
      // Subscribe to new messages
      const channel = supabase
        .channel('nav-messages')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        }, () => {
          fetchUnreadCount();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    if (!user) return;
    
    const { count } = await supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("receiver_id", user.id)
      .eq("read", false);
    
    setUnreadCount(count || 0);
  };

  const links = [
    { icon: Home, label: "Discover", path: "/" },
    { icon: MessageSquare, label: "Feed", path: "/feed" },
    { icon: Mail, label: "Messages", path: "/messages", badge: unreadCount },
    { icon: Heart, label: "Network", path: "/network" },
    { icon: Bookmark, label: "Saved", path: "/bookmarks" },
    { icon: UserCheck, label: "Requests", path: "/requests" },
    { icon: User, label: "Profile", path: "/profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border lg:top-0 lg:bottom-auto lg:border-t-0 lg:border-b shadow-sm transition-all duration-300 ease-in-out">
      <div className="container mx-auto px-1 lg:px-6 max-w-7xl">
        <div className="flex items-center justify-between h-14 lg:h-16">
          <Link 
            to="/" 
            className="hidden lg:flex items-center gap-2 text-xl font-bold transition-all duration-200 hover:scale-105"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/60 rounded-lg flex items-center justify-center text-sm transition-all duration-200 hover:rotate-6">
              DM
            </div>
            <span className="transition-colors duration-200">DevMatch</span>
          </Link>

          <div className="flex justify-around w-full lg:flex-1 lg:justify-center lg:gap-1 overflow-x-auto scrollbar-hide">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "flex flex-col lg:flex-row items-center gap-0.5 lg:gap-2 px-1.5 lg:px-4 py-2 transition-all duration-300 ease-in-out min-w-0 flex-shrink-0 relative rounded-lg transform hover:scale-105",
                    isActive
                      ? "text-foreground lg:bg-accent scale-105"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  )}
                >
                  <Icon className={cn(
                    "w-4 h-4 lg:w-5 lg:h-5 flex-shrink-0 transition-all duration-300",
                    isActive && "scale-110"
                  )} />
                  {link.badge && link.badge > 0 && (
                    <span className="absolute -top-1 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:top-1 lg:right-2 bg-destructive text-destructive-foreground text-[10px] rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 font-medium animate-pulse">
                      {link.badge > 99 ? "99+" : link.badge}
                    </span>
                  )}
                  <span className={cn(
                    "text-[9px] lg:text-sm font-medium truncate hidden sm:inline transition-all duration-300",
                    isActive && "font-semibold"
                  )}>{link.label}</span>
                  {isActive && (
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 lg:w-8 lg:h-0.5 bg-primary rounded-full animate-in fade-in slide-in-from-bottom-1 duration-300" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2">
            <NotificationBell />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/profile")}
              className="gap-2"
            >
              <User className="w-4 h-4" />
              <span className="hidden xl:inline">Profile</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
