import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

function AdminRoute() {
  const { user, loading: authLoading } = useAuth();

  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    const checkAdmin = async () => {
      if (authLoading) return;

      if (!user) {
        if (active) setChecking(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role, status")
          .eq("id", user.id)
          .single();

        if (error) throw error;

        if (active) {
          setIsAdmin(data?.role === "admin" && data?.status === "Active");
        }
      } catch (error) {
        console.error("Admin Verification Error:", error.message);

        if (active) setIsAdmin(false);
      } finally {
        if (active) setChecking(false);
      }
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  if (authLoading || checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#11101C]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-500/20 border-t-green-500" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;
