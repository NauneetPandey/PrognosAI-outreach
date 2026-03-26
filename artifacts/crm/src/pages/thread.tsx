import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetContact, useUpdateContactStatus, useCreateCommunication,
  useUpdateContact, useConfirmLetterSent,
  type UpdateStatusRequest
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Loader2, Phone, Mail, Calendar, MessageSquare, FileText, Activity, Edit2, CheckSquare, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

export default function Thread() {
  const { id } = useParams();
  const contactId = Number(id);
  const { toast } = useToast();

  const { data: contact, isLoading, refetch } = useGetContact(contactId, {
    query: { enabled: !!contactId }
  });

  const { mutate: updateStatus } = useUpdateContactStatus({
    mutation: {
      onSuccess: () => { toast({ title: "Status Updated" }); refetch(); },
      onError: (e) => toast({ variant: "destructive", title: "Error", description: e.message })
    }
  });

  const { mutate: logComm, isPending: logging } = useCreateCommunication({
    mutation: {
      onSuccess: () => { toast({ title: "Logged successfully" }); refetch(); setIsOpen(false); setLogBody(""); },
      onError: (e) => toast({ variant: "destructive", title: "Error", description: e.message })
    }
  });

  const { mutate: updateContact, isPending: updatingContact } = useUpdateContact({
    mutation: {
      onSuccess: () => { toast({ title: "Contact updated" }); refetch(); setEditingFollowup(false); setEditingNotes(false); },
      onError: (e) => toast({ variant: "destructive", title: "Update failed", description: e.message })
    }
  });

  const { mutate: confirmLetter, isPending: confirmingLetter } = useConfirmLetterSent({
    mutation: {
      onSuccess: () => { toast({ title: "Letter send logged" }); refetch(); setLetterOpen(false); },
      onError: (e) => toast({ variant: "destructive", title: "Confirm failed", description: e.message })
    }
  });

  const [isOpen, setIsOpen] = useState(false);
  const [logType, setLogType] = useState<"call" | "meeting" | "message" | "email_received">("call");
  const [logBody, setLogBody] = useState("");

  const [editingFollowup, setEditingFollowup] = useState(false);
  const [followupDate, setFollowupDate] = useState("");

  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");

  const [letterOpen, setLetterOpen] = useState(false);
  const [letterSubject, setLetterSubject] = useState("");
  const [letterBody, setLetterBody] = useState("");

  if (isLoading || !contact) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateStatus({ id: contactId, data: { status: e.target.value as UpdateStatusRequest["status"] } });
  };

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logComm({ data: { contactId, type: logType, body: logBody } });
  };

  const handleSaveFollowup = () => {
    updateContact({ id: contactId, data: { nextFollowupDate: followupDate || null } });
  };

  const handleSaveNotes = () => {
    updateContact({ id: contactId, data: { notes: notesValue } });
  };

  const handleConfirmLetter = (e: React.FormEvent) => {
    e.preventDefault();
    confirmLetter({ data: { contactId, subject: letterSubject || null, body: letterBody || null, sentAt: new Date().toISOString() } });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "email_sent": return <Mail className="text-blue-500" />;
      case "email_received": return <Mail className="text-green-500" />;
      case "call": return <Phone className="text-orange-500" />;
      case "meeting": return <Calendar className="text-purple-500" />;
      case "message": return <MessageSquare className="text-slate-500" />;
      case "letter_sent": return <FileText className="text-slate-800" />;
      default: return <Activity className="text-slate-400" />;
    }
  };

  type CommEntry = (typeof contact.communications)[number] & { isStatus: false; date: Date };
  type StatusEntry = (typeof contact.statusLog)[number] & { isStatus: true; date: Date };
  type TimelineEntry = CommEntry | StatusEntry;

  const timeline: TimelineEntry[] = [
    ...contact.communications.map((c) => ({ ...c, isStatus: false as const, date: new Date(c.timestamp) })),
    ...contact.statusLog.map((s) => ({ ...s, isStatus: true as const, date: new Date(s.changedAt) }))
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col gap-6 pb-10">
      <Link href="/leads" className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 group w-fit">
        <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-1 transition-transform" />
        Back to Leads
      </Link>

      {/* Header Card */}
      <Card className="border-slate-200 shadow-lg rounded-2xl overflow-hidden bg-white shrink-0">
        <div className="bg-gradient-to-r from-slate-900 to-sidebar p-6 flex justify-between items-start text-white">
          <div>
            <h1 className="text-3xl font-display font-bold mb-1">{contact.name}</h1>
            <p className="text-slate-300 text-sm">{contact.role} @ <span className="font-semibold text-white">{contact.orgName}</span></p>
            <div className="flex gap-4 mt-4 text-sm text-slate-300">
              {contact.email && <span className="flex items-center"><Mail className="w-4 h-4 mr-1.5 opacity-70" /> {contact.email}</span>}
              {contact.phone && <span className="flex items-center"><Phone className="w-4 h-4 mr-1.5 opacity-70" /> {contact.phone}</span>}
            </div>
          </div>
          <div className="text-right">
            <select
              value={contact.status}
              onChange={handleStatusChange}
              className="bg-white/10 border border-white/20 text-white text-sm font-medium rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-teal-400 appearance-none capitalize"
            >
              <option value="identified" className="text-slate-900">Identified</option>
              <option value="contacted" className="text-slate-900">Contacted</option>
              <option value="responded" className="text-slate-900">Responded</option>
              <option value="in_discussion" className="text-slate-900">In Discussion</option>
              <option value="closed_won" className="text-slate-900">Closed Won</option>
              <option value="closed_lost" className="text-slate-900">Closed Lost</option>
            </select>
          </div>
        </div>

        {/* Follow-up date + Notes meta row */}
        <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100">
          <div className="p-4">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Next Follow-up</p>
            {editingFollowup ? (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  className="h-8 text-sm rounded-lg"
                  defaultValue={contact.nextFollowupDate ? contact.nextFollowupDate.split("T")[0] : ""}
                  onChange={(e) => setFollowupDate(e.target.value)}
                />
                <Button size="sm" onClick={handleSaveFollowup} disabled={updatingContact} className="h-8 text-xs bg-primary hover:bg-teal-600 text-white rounded-lg px-3">
                  {updatingContact ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingFollowup(false)} className="h-8 text-xs rounded-lg px-2">Cancel</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-sm text-slate-700">
                  {contact.nextFollowupDate ? format(new Date(contact.nextFollowupDate), "dd MMM yyyy") : <span className="text-slate-400 italic">Not set</span>}
                </p>
                <button onClick={() => { setEditingFollowup(true); setFollowupDate(contact.nextFollowupDate?.split("T")[0] ?? ""); }} className="text-slate-400 hover:text-primary">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          <div className="p-4">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Notes</p>
            {editingNotes ? (
              <div className="flex flex-col gap-2">
                <Textarea
                  className="text-sm rounded-lg h-20 resize-none bg-slate-50"
                  defaultValue={contact.notes ?? ""}
                  onChange={(e) => setNotesValue(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSaveNotes} disabled={updatingContact} className="h-8 text-xs bg-primary hover:bg-teal-600 text-white rounded-lg px-3">
                    {updatingContact ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingNotes(false)} className="h-8 text-xs rounded-lg px-2">Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <p className="text-sm text-slate-700 line-clamp-2 flex-1">
                  {contact.notes || <span className="text-slate-400 italic">No notes</span>}
                </p>
                <button onClick={() => { setEditingNotes(true); setNotesValue(contact.notes ?? ""); }} className="text-slate-400 hover:text-primary shrink-0 mt-0.5">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 shrink-0">
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" onClick={() => setLogType("call")} className="rounded-xl border-slate-200 hover:bg-slate-50 shadow-sm">
              <Phone className="w-4 h-4 mr-2 text-orange-500" /> Log Call
            </Button>
          </DialogTrigger>
          <DialogTrigger asChild>
            <Button variant="outline" onClick={() => setLogType("meeting")} className="rounded-xl border-slate-200 hover:bg-slate-50 shadow-sm">
              <Calendar className="w-4 h-4 mr-2 text-purple-500" /> Log Meeting
            </Button>
          </DialogTrigger>
          <DialogTrigger asChild>
            <Button variant="outline" onClick={() => setLogType("email_received")} className="rounded-xl border-slate-200 hover:bg-slate-50 shadow-sm">
              <Mail className="w-4 h-4 mr-2 text-green-500" /> Log Reply
            </Button>
          </DialogTrigger>
          <DialogTrigger asChild>
            <Button variant="outline" onClick={() => setLogType("message")} className="rounded-xl border-slate-200 hover:bg-slate-50 shadow-sm">
              <MessageSquare className="w-4 h-4 mr-2 text-slate-500" /> Log Message
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-2xl p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-xl capitalize">Log {logType.replace("_", " ")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleLogSubmit} className="space-y-4 mt-4">
              <Textarea
                value={logBody}
                onChange={(e) => setLogBody(e.target.value)}
                placeholder="Enter details, notes, or paste email reply..."
                className="h-32 rounded-xl bg-slate-50 border-slate-200 resize-none"
                required
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={logging} className="rounded-xl bg-primary hover:bg-teal-600 text-white">
                  {logging && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save Log
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Formal Letter Confirmation */}
        <Dialog open={letterOpen} onOpenChange={setLetterOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="rounded-xl border-slate-200 hover:bg-slate-50 shadow-sm">
              <CheckSquare className="w-4 h-4 mr-2 text-slate-600" /> Confirm Letter Sent
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-2xl p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">Confirm Formal Letter Sent</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-slate-500 mt-2 mb-4">Record that a formal letter has been dispatched to this contact. This will be logged in the activity thread.</p>
            <form onSubmit={handleConfirmLetter} className="space-y-4">
              <Input
                value={letterSubject}
                onChange={(e) => setLetterSubject(e.target.value)}
                placeholder="Letter subject (optional)"
                className="rounded-xl h-11 bg-slate-50"
              />
              <Textarea
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                placeholder="Brief description or reference (optional)..."
                className="h-24 rounded-xl bg-slate-50 border-slate-200 resize-none"
              />
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setLetterOpen(false)} className="rounded-xl">Cancel</Button>
                <Button type="submit" disabled={confirmingLetter} className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white">
                  {confirmingLetter && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <FileText className="w-4 h-4 mr-2" /> Confirm & Log
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Timeline */}
      <Card className="flex-1 border-slate-200 shadow-md rounded-2xl bg-white overflow-hidden flex flex-col">
        <div className="bg-slate-50 border-b border-slate-100 p-4 shrink-0">
          <h3 className="font-semibold text-slate-800">Activity Thread</h3>
        </div>
        <CardContent className="p-6 overflow-y-auto flex-1 bg-slate-50/30">
          <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
            {timeline.length === 0 ? (
              <p className="text-center text-slate-400 mt-10">No activity yet.</p>
            ) : (
              timeline.map((item, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-white shadow-sm shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                    {item.isStatus ? <Activity className="w-4 h-4 text-slate-400" /> : getIcon(item.type)}
                  </div>
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-800 text-sm">
                        {item.isStatus
                          ? `Status → ${item.newStatus.replace(/_/g, " ")}`
                          : item.type.replace(/_/g, " ").toUpperCase()}
                      </span>
                      <time className="text-xs text-slate-400 font-medium">{format(item.date, "MMM d, h:mm a")}</time>
                    </div>
                    {!item.isStatus && item.subject && <p className="text-sm font-medium text-slate-700 mt-2 mb-1">{item.subject}</p>}
                    {!item.isStatus && item.body && <p className="text-sm text-slate-600 line-clamp-4 leading-relaxed">{item.body}</p>}
                    <p className="text-xs text-slate-400 mt-3 font-medium flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-slate-200 flex items-center justify-center text-[8px] text-slate-600 uppercase">
                        {item.isStatus ? item.changedByName?.charAt(0) : item.loggedByName?.charAt(0)}
                      </span>
                      {item.isStatus ? item.changedByName : item.loggedByName}
                    </p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
