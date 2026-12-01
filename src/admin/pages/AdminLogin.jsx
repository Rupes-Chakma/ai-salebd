import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { ShieldCheck, Eye, EyeOff, Mail, Lock } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

function AdminLogin() {
  const navigate = useNavigate();
  const { signIn, signOut } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const { user } = await signIn({
        email: email.trim(),
        password,
      });

      if (!user) {
        throw new Error("Unable to authenticate your account.");
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, status")
        .eq("id", user.id)
        .single();

      if (error) {
        await signOut();
        throw new Error("Admin profile not found. Please contact support.");
      }

      if (profile?.role !== "admin" || profile?.status !== "Active") {
        await signOut();
        toast.error("Access denied. You are not an active administrator.");
        return;
      }

      toast.success("Admin login successful!");
      navigate("/admin", { replace: true });
    } catch (error) {
      console.error("Admin Login Error:", error);
      toast.error(error.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0A12] px-4 py-10 text-white">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-green-500/20 bg-green-500/10">
            <ShieldCheck className="h-8 w-8 text-green-400" />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Admin <span className="text-green-400">Login</span>
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Sign in to access your AI-SaleBD dashboard
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#151420] p-6 shadow-2xl sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />

                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0D0C14] py-3 pl-12 pr-4 text-white outline-none transition placeholder:text-gray-600 focus:border-green-500"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />

                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0D0C14] py-3 pl-12 pr-12 text-white outline-none transition placeholder:text-gray-600 focus:border-green-500"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-green-400"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-green-500 px-4 py-3 font-semibold text-black transition hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Verifying Admin..." : "Sign In to Dashboard"}
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-5 text-center">
            <Link
              to="/"
              className="text-sm text-gray-400 transition hover:text-green-400"
            >
              ← Back to Website
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-600">
          Protected Admin Portal · AI-SaleBD
        </p>
      </div>
    </div>
  );
}

export default AdminLogin;
