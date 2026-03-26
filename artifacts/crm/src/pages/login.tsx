import { useState } from "react";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowRight, UserPlus } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const logoForLight = `${import.meta.env.BASE_URL}images/prognosai-logo-dark.png`;
const logoForDark = `${import.meta.env.BASE_URL}images/prognosai-logo-light.png`;

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const { toast } = useToast();

  const { mutate: doLogin, isPending } = useLogin({
    mutation: {
      onSuccess: (data) => {
        login(data.user);
        toast({ title: "Welcome back!", description: "Successfully logged in." });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Login failed",
          description: "Invalid email or password. Please try again.",
        });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doLogin({ data: { email, password } });
  };

  return (
    <div className="min-h-screen w-full flex bg-white">
      {/* Left side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Brand identity block */}
          <div className="flex flex-col items-center text-center mb-10">
            <img
              src={logoForLight}
              alt="PrognosAI"
              className="w-52 h-auto mb-4"
            />
            <span className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
              Outreach CRM
            </span>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-2xl font-display font-bold text-slate-900 mb-1.5">
              Sign in to your workspace
            </h1>
            <p className="text-sm text-slate-500">
              Manage data partnership outreach for PrognosAI.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Work Email
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@prognosai.in"
                required
                className="h-12 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#1e6fba]/20 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Password
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="h-12 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#1e6fba]/20 transition-all"
              />
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="w-full h-12 text-base font-semibold rounded-xl bg-[#1e6fba] hover:bg-[#1a5fa0] text-white shadow-lg shadow-[#1e6fba]/25 transition-all group mt-2"
            >
              {isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500 mb-3">
              Don't have access yet?
            </p>
            <Link href="/request-access">
              <Button
                variant="outline"
                className="w-full h-11 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 group"
              >
                <UserPlus className="w-4 h-4 mr-2 text-[#f5a623]" />
                Request Access
              </Button>
            </Link>
          </div>

          <p className="text-center text-xs text-slate-400 mt-8">
            Internal tool — PrognosAI Technologies Pvt. Ltd.
          </p>
        </motion.div>
      </div>

      {/* Right side - Branded dark panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#0a1628] overflow-hidden flex-col items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1e6fba]/30 to-[#0a1628]" />
        <img
          src={`${import.meta.env.BASE_URL}images/login-bg.png`}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="relative z-10 flex flex-col items-center text-center p-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="mb-12"
          >
            {/* Logo badge on dark background */}
            <div className="inline-block bg-white rounded-2xl px-6 py-4 shadow-2xl mb-10">
              <img
                src={logoForDark}
                alt="PrognosAI"
                className="w-52 h-auto"
              />
            </div>

            <h2 className="text-4xl font-display font-bold text-white mb-5 leading-tight">
              Data Partnerships<br />
              <span className="text-[#f5a623]">Accelerated.</span>
            </h2>
            <p className="text-lg text-slate-300 max-w-sm mx-auto leading-relaxed">
              Identify, compose, and track outreach to leading research institutions and health organizations across India.
            </p>
          </motion.div>

          <div className="grid grid-cols-3 gap-6 w-full max-w-sm">
            {[
              { num: "72+", label: "Target Orgs" },
              { num: "AI", label: "Powered Drafts" },
              { num: "3", label: "Role Levels" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center backdrop-blur-sm"
              >
                <div className="text-2xl font-display font-bold text-[#f5a623]">
                  {stat.num}
                </div>
                <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
