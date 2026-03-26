import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const logoForLight = `${import.meta.env.BASE_URL}images/prognosai-logo-dark.png`;
const logoForDark = `${import.meta.env.BASE_URL}images/prognosai-logo-light.png`;

export default function RequestAccess() {
  const [name, setName] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [requestedRole, setRequestedRole] = useState<"editor" | "viewer">("viewer");
  const [organization, setOrganization] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !personalEmail.trim()) return;

    setLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const response = await fetch(`${base}/api/access-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          personalEmail,
          workEmail: workEmail || undefined,
          requestedRole,
          organization: organization || undefined,
          reason: reason || undefined,
        }),
      });
      if (response.ok) {
        setSubmitted(true);
      } else {
        throw new Error("Request failed");
      }
    } catch {
      toast({ variant: "destructive", title: "Submission failed", description: "Please try again or contact contact@prognosai.in" });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen w-full flex bg-white">
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md text-center"
          >
            <div className="flex flex-col items-center mb-10">
              <img src={logoForLight} alt="PrognosAI" className="w-64 h-auto mb-3" />
              <span className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Outreach CRM</span>
            </div>
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-6" />
            <h1 className="text-3xl font-display font-bold text-slate-900 mb-3">
              Request Submitted!
            </h1>
            <p className="text-slate-500 mb-8 leading-relaxed">
              Your access request has been submitted. Our admin team will review it and you'll receive an email at <strong className="text-slate-700">{personalEmail}</strong> once a decision has been made.
            </p>
            <Link href="/login">
              <Button className="bg-[#1e6fba] hover:bg-[#1a5fa0] text-white rounded-xl px-8 h-11">
                Back to Login
              </Button>
            </Link>
          </motion.div>
        </div>
        <div className="hidden lg:flex lg:w-1/2 relative bg-[#0a1628] overflow-hidden flex-col items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-[#1e6fba]/30 to-[#0a1628]" />
          <div className="relative z-10 text-center p-16 flex flex-col items-center">
            <div className="inline-block bg-white rounded-2xl px-8 py-5 shadow-2xl mb-8">
              <img src={logoForDark} alt="PrognosAI" className="w-64 h-auto" />
            </div>
            <p className="text-slate-300 text-lg max-w-sm mx-auto">Preventive health AI for India — managing data partnerships that save lives.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-white">
      {/* Left side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-20 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md py-8"
        >
          {/* Brand identity block */}
          <div className="flex flex-col items-center text-center mb-8">
            <img src={logoForLight} alt="PrognosAI" className="w-64 h-auto mb-3" />
            <span className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Outreach CRM</span>
          </div>

          <Link href="/login" className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 mb-6 group">
            <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-1 transition-transform" />
            Back to login
          </Link>

          <h1 className="text-2xl font-display font-bold text-slate-900 mb-1.5">
            Request Access
          </h1>
          <p className="text-sm text-slate-500 mb-8">
            Fill in your details and we'll review your request and notify you by email.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Full Name <span className="text-red-500">*</span></label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Ravi Sharma"
                required
                className="h-11 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Personal Email <span className="text-red-500">*</span>
              </label>
              <Input
                type="email"
                value={personalEmail}
                onChange={(e) => setPersonalEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                required
                className="h-11 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
              />
              <p className="text-xs text-slate-400">We'll send your credentials and updates to this email.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                PrognosAI Work Email <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <Input
                type="email"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="yourname@prognosai.in"
                className="h-11 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Requested Access Level</label>
              <div className="grid grid-cols-2 gap-3">
                {(["viewer", "editor"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRequestedRole(role)}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium text-left transition-all ${
                      requestedRole === role
                        ? "border-[#1e6fba] bg-[#1e6fba]/5 text-[#1e6fba]"
                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <div className="font-semibold capitalize">{role}</div>
                    <div className="text-xs text-slate-400 mt-0.5 font-normal">
                      {role === "viewer" ? "Read-only access" : "Can compose & send"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Organisation <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <Input
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="PrognosAI / Your Organization"
                className="h-11 px-4 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Reason for Access <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe why you need access to the CRM..."
                className="min-h-[80px] px-4 py-3 rounded-xl border-slate-200 bg-slate-50 focus:bg-white resize-none text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !name.trim() || !personalEmail.trim()}
              className="w-full h-12 text-base font-semibold rounded-xl bg-[#1e6fba] hover:bg-[#1a5fa0] text-white shadow-lg shadow-[#1e6fba]/20 mt-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Submit Request"
              )}
            </Button>
          </form>

          <p className="text-center text-xs text-slate-400 mt-8">
            Internal tool — PrognosAI Technologies Pvt. Ltd.
          </p>
        </motion.div>
      </div>

      {/* Right side - Branded */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#0a1628] overflow-hidden flex-col items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1e6fba]/30 to-[#0a1628]" />
        <div className="relative z-10 flex flex-col items-center text-center p-16 space-y-6">
          <div className="inline-block bg-white rounded-2xl px-6 py-4 shadow-2xl">
            <img src={logoForDark} alt="PrognosAI" className="w-52 h-auto" />
          </div>
          <h2 className="text-3xl font-display font-bold text-white">
            Join the team<br /><span className="text-[#f5a623]">driving impact.</span>
          </h2>
          <p className="text-slate-300 max-w-sm leading-relaxed">
            The PrognosAI CRM helps our team manage outreach to hospitals, labs, and government bodies across India to build a comprehensive preventive health dataset.
          </p>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 max-w-xs text-left">
            <p className="text-sm text-slate-300 italic">
              "Connecting with the right data partners is what will make preventive health AI truly impactful for India."
            </p>
            <p className="text-xs text-[#f5a623] font-semibold mt-3">— PrognosAI Leadership</p>
          </div>
        </div>
      </div>
    </div>
  );
}
