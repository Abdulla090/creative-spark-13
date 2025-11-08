import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";

export const useOnlineStatus = () => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Update last_seen on mount
    updateLastSeen();

    // Update last_seen every minute
    const interval = setInterval(updateLastSeen, 60000);

    // Update last_seen on page visibility change
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        updateLastSeen();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user]);

  const updateLastSeen = async () => {
    if (!user) return;
    
    await supabase.rpc("update_last_seen");
  };
};
