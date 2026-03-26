import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowLeft, CheckCircle, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const logoDayTheme = `${import.meta.env.BASE_URL}images/prognosai-logo-day.svg`;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      await fetch(`${base}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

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

        <Link href="/login" className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 mb-6 group">
          <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-1 transition-transform" />
          Back to login
        </Link>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-8"
          >
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-5" />
            <h1 className="text-2xl font-display font-bold text-slate-900 mb-3">Check your email</h1>
            <p className="text-slate-500 leading-relaxed mb-2">
              If an account exists for <strong className="text-slate-700">{email}</strong>, we've sent a password reset link.
            </p>
            <p className="text-sm text-slate-400">The link expires in 1 hour.</p>
          </motion.div>
        ) : (
          <>
            <h1 className="text-2xl font-display font-bold text-slate-900 mb-1.5">
              Reset your password
            </h1>
            <p className="text-sm text-slate-500 mb-8">
              Enter your email and we'll send you a link to reset your password.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Email Address</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@prognosai.in"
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
                    <Mail className="w-5 h-5 mr-2" />
                    Send Reset Link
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
