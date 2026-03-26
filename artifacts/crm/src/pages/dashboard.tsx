import { useGetDashboardActions, useGetDashboardPipeline, useGetDashboardActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow, format } from "date-fns";
import { Link } from "wouter";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell 
} from "recharts";
import { Phone, Mail, Calendar, MessageSquare, FileText, ArrowRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: actions, isLoading: loadingActions } = useGetDashboardActions();
  const { data: pipeline, isLoading: loadingPipeline } = useGetDashboardPipeline();
  const { data: activity, isLoading: loadingActivity } = useGetDashboardActivity();

  if (loadingActions || loadingPipeline || loadingActivity) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  // Format pipeline data for chart
  const pipelineData = [
    { name: "Identified", Research: pipeline?.research.identified || 0, Govt: pipeline?.government.identified || 0, Clinical: pipeline?.clinical.identified || 0 },
    { name: "Contacted", Research: pipeline?.research.contacted || 0, Govt: pipeline?.government.contacted || 0, Clinical: pipeline?.clinical.contacted || 0 },
    { name: "Responded", Research: pipeline?.research.responded || 0, Govt: pipeline?.government.responded || 0, Clinical: pipeline?.clinical.responded || 0 },
    { name: "Discussion", Research: pipeline?.research.inDiscussion || 0, Govt: pipeline?.government.inDiscussion || 0, Clinical: pipeline?.clinical.inDiscussion || 0 },
    { name: "Won", Research: pipeline?.research.closedWon || 0, Govt: pipeline?.government.closedWon || 0, Clinical: pipeline?.clinical.closedWon || 0 },
  ];

  const getIcon = (type: string) => {
    switch (type) {
      case 'email_sent': case 'email_received': return <Mail className="w-4 h-4" />;
      case 'call': return <Phone className="w-4 h-4" />;
      case 'meeting': return <Calendar className="w-4 h-4" />;
      case 'message': return <MessageSquare className="w-4 h-4" />;
      case 'letter_sent': return <FileText className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'identified': return 'bg-slate-100 text-slate-700';
      case 'contacted': return 'bg-blue-100 text-blue-700';
      case 'responded': return 'bg-yellow-100 text-yellow-700';
      case 'in_discussion': return 'bg-purple-100 text-purple-700';
      case 'closed_won': return 'bg-teal-100 text-teal-700';
      case 'closed_lost': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full pb-6">
      {/* Panel A: Actions Today */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="h-[calc(100vh-8rem)] flex flex-col border-slate-200 shadow-md">
          <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-display text-slate-800 flex items-center justify-between">
              Actions Today
              <Badge variant="secondary" className="bg-primary/10 text-primary">{actions?.followupsDue.length || 0} Due</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            <div className="divide-y divide-slate-100">
              {actions?.followupsDue.length === 0 && actions?.unrespondedReplies.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-sm">No actions due today. Great job!</div>
              ) : (
                <>
                  {actions?.unrespondedReplies.map((action, i) => (
                    <Link key={`reply-${i}`} href={`/thread/${action.contactId}`} className="block hover:bg-slate-50 transition-colors p-4 group">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-slate-800 group-hover:text-primary transition-colors">{action.contactName}</p>
                          <p className="text-sm text-slate-500">{action.orgName}</p>
                        </div>
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Needs Reply</Badge>
                      </div>
                      <div className="flex items-center text-xs text-slate-400 mt-2">
                        <ArrowRight className="w-3 h-3 mr-1" /> View Thread
                      </div>
                    </Link>
                  ))}
                  {actions?.followupsDue.map((action, i) => (
                    <Link key={`follow-${i}`} href={`/thread/${action.contactId}`} className="block hover:bg-slate-50 transition-colors p-4 group">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-slate-800 group-hover:text-primary transition-colors">{action.contactName}</p>
                          <p className="text-sm text-slate-500">{action.orgName}</p>
                        </div>
                        <Badge variant="outline" className={getStatusColor(action.status)}>
                          {action.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <div className="flex items-center text-xs text-slate-400 mt-2">
                        <Calendar className="w-3 h-3 mr-1" /> Due: {action.nextFollowupDate ? format(new Date(action.nextFollowupDate), "MMM d") : "Today"}
                      </div>
                    </Link>
                  ))}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Panel B: Pipeline Funnel */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="h-[calc(100vh-8rem)] flex flex-col border-slate-200 shadow-md">
          <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-display text-slate-800">Pipeline Funnel</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-6 flex flex-col justify-center min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} layout="vertical" margin={{ top: 0, right: 0, left: 30, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="Research" stackId="a" fill="#0D9488" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Govt" stackId="a" fill="#334155" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Clinical" stackId="a" fill="#94A3B8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-6 text-sm text-slate-500">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[#0D9488]"></div>Research</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[#334155]"></div>Govt</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[#94A3B8]"></div>Clinical</div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Panel C: Recent Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="h-[calc(100vh-8rem)] flex flex-col border-slate-200 shadow-md">
          <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-display text-slate-800">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
              {!activity?.length ? (
                <div className="text-center text-slate-500 text-sm mt-10">No recent activity.</div>
              ) : (
                activity.map((item, i) => (
                  <div key={item.id} className="flex gap-4 relative">
                    {i !== activity.length - 1 && <div className="absolute top-8 left-4 bottom-[-24px] w-px bg-slate-200" />}
                    <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0 relative z-10">
                      {getIcon(item.type)}
                    </div>
                    <div className="pt-1.5 flex-1">
                      <p className="text-sm font-medium text-slate-800">
                        <span className="font-semibold">{item.userName}</span> {item.description}
                      </p>
                      {item.contactName && (
                        <p className="text-sm text-slate-500 mt-0.5">
                          {item.contactName} • {item.orgName}
                        </p>
                      )}
                      <p className="text-xs text-slate-400 mt-1">
                        {formatDistanceToNow(new Date(item.timestamp))} ago
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
