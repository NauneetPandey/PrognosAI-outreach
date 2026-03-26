import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle, KeyRound } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useSearch } from "wouter";

const logoDayTheme = `${import.meta.env.BASE_URL}images/prognosai-logo-day.svg`;

export default function ResetPassword() {
  const search = useSearch();
  const token = new URLSearchParams(search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
      } else {
        setError(data.message || "Reset failed. The link may have expired.");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white p-8">
        <div className="text-center max-w-md">
          <img src={logoDayTheme} alt="PrognosAI" className="w-64 h-auto mb-8" />
          <h1 className="text-2xl font-display font-bold text-slate-900 mb-3">Invalid Reset Link</h1>
          <p className="text-slate-500 mb-6">This password reset link is missing or invalid.</p>
          <Link href="/forgot-password">
            <Button className="bg-[#1e6fba] hover:bg-[#1a5fa0] text-white rounded-xl px-8 h-11">
              Request New Link
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="relative mb-10">
          <img src={logoDayTheme} alt="PrognosAI" className="w-64 h-auto" />
        </div>

        {success ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-8"
          >
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-5" />
            <h1 className="text-2xl font-display font-bold text-slate-900 mb-3">Password Reset!</h1>
            <p className="text-slate-500 mb-6">Your password has been updated successfully.</p>
            <Link href="/login">
              <Button className="bg-[#1e6fba] hover:bg-[#1a5fa0] text-white rounded-xl px-8 h-11">
                Sign In
              </Button>
            </Link>
          </motion.div>
        ) : (
          <>
            <h1 className="text-2xl font-display font-bold text-slate-900 mb-1.5">
              Set new password
            </h1>
            <p className="text-sm text-slate-500 mb-8">
              Choose a new password for your account.
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 mb-5">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">New Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  className="h-12 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#1e6fba]/20 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Confirm Password</label>
                <Input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  className="h-12 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#1e6fba]/20 transition-all"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 text-base font-semibold rounded-xl bg-[#1e6fba] hover:bg-[#1a5fa0] text-white shadow-lg shadow-[#1e6fba]/25 transition-all group mt-2"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <KeyRound className="w-5 h-5 mr-2" />
                    Reset Password
                  </>
                )}
              </Button>
            </form>
          </>
        )}

        <p className="text-center text-xs text-slate-400 mt-10">
          Internal tool — PrognosAI Technologies Pvt. Ltd.
        </p>
      </motion.div>
    </div>
  );
}
