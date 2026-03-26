import { useState } from "react";
import { useListContacts, useListTemplates, useDraftEmail, useSendEmail, useGenerateLetter } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Wand2, Send, Download } from "lucide-react";
import { motion } from "framer-motion";

export default function Composer() {
  const [mode, setMode] = useState<"informal" | "formal">("informal");
  const [contactId, setContactId] = useState<string>("");
  const [templateId, setTemplateId] = useState<string>("");
  const [datasetName, setDatasetName] = useState("");
  const [specificAsk, setSpecificAsk] = useState("");
  const [yourName, setYourName] = useState("");
  
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const { toast } = useToast();
  const { data: contacts } = useListContacts();
  const { data: templates } = useListTemplates({ mode });

  const { mutate: draftEmail, isPending: drafting } = useDraftEmail({
    mutation: {
      onSuccess: (res) => {
        setDraftSubject(res.subject || "");
        setDraftBody(res.body);
        toast({ title: "Draft generated", description: "AI has personalized your message." });
      },
      onError: (e) => toast({ variant: "destructive", title: "Failed to generate", description: e.message })
    }
  });

  const { mutate: sendEmail, isPending: sending } = useSendEmail({
    mutation: {
      onSuccess: () => {
        toast({ title: "Email Sent!", description: "Message sent via SMTP and logged." });
        setDraftSubject("");
        setDraftBody("");
      },
      onError: (e) => toast({ variant: "destructive", title: "Send failed", description: e.message })
    }
  });

  const { mutateAsync: generateLetter, isPending: downloading } = useGenerateLetter();

  const handleGenerate = () => {
    if (!contactId || !templateId) {
      toast({ variant: "destructive", title: "Error", description: "Select contact and template" });
      return;
    }
    draftEmail({
      data: {
        contactId: Number(contactId),
        templateId: Number(templateId),
        mode,
        datasetName,
        specificAsk,
        yourName
      }
    });
  };

  const handleSend = () => {
    if (!contactId || !draftBody) return;
    sendEmail({
      data: {
        contactId: Number(contactId),
        subject: draftSubject,
        body: draftBody,
        templateId: templateId ? Number(templateId) : undefined
      }
    });
  };

  const handleDownloadLetter = async () => {
    if (!contactId || !templateId) return;
    try {
      const blob = await generateLetter({
        data: {
          contactId: Number(contactId),
          templateId: Number(templateId),
          datasetName,
          specificAsk,
          yourName,
          subject: draftSubject,
          body: draftBody || undefined
        }
      });
      // Download blob
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Formal_Letter_${contactId}.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast({ title: "Downloaded", description: "DOCX file generated successfully. Remember to confirm sending in Thread Tracker." });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast({ variant: "destructive", title: "Generation failed", description: msg });
    }
  };

  return (
    <div className="h-full flex flex-col max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-slate-900">Outreach Composer</h1>
        <p className="text-slate-500 mt-1">Generate highly personalized messages using AI context.</p>
      </div>

      <Tabs value={mode} onValueChange={(v) => { if (v === "informal" || v === "formal") setMode(v); }} className="flex-1 flex flex-col">
        <TabsList className="bg-slate-200/50 p-1 rounded-xl w-fit mb-6">
          <TabsTrigger value="informal" className="rounded-lg px-8 data-[state=active]:bg-white data-[state=active]:shadow-sm">Email (SMTP)</TabsTrigger>
          <TabsTrigger value="formal" className="rounded-lg px-8 data-[state=active]:bg-white data-[state=active]:shadow-sm">Formal Letter (DOCX)</TabsTrigger>
        </TabsList>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Settings Panel */}
          <Card className="lg:col-span-4 border-slate-200 shadow-md rounded-2xl bg-white overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-100 p-4">
              <h3 className="font-semibold text-slate-800">Parameters</h3>
            </div>
            <CardContent className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Target Contact</label>
                <select 
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                >
                  <option value="">Select a contact...</option>
                  {contacts?.map(c => <option key={c.id} value={c.id}>{c.name} ({c.orgName})</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Template</label>
                <select 
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                >
                  <option value="">Select template...</option>
                  {templates?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Dataset Name <span className="text-slate-400 font-normal">(Optional)</span></label>
                <Input value={datasetName} onChange={(e) => setDatasetName(e.target.value)} className="h-11 rounded-xl bg-slate-50" placeholder="e.g. Oncology Genomes" />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Specific Ask <span className="text-slate-400 font-normal">(Optional)</span></label>
                <Textarea value={specificAsk} onChange={(e) => setSpecificAsk(e.target.value)} className="rounded-xl bg-slate-50 resize-none h-20" placeholder="What exactly do you want from them?" />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Sign-off Name</label>
                <Input value={yourName} onChange={(e) => setYourName(e.target.value)} className="h-11 rounded-xl bg-slate-50" placeholder="Your Name" />
              </div>

              <Button onClick={handleGenerate} disabled={drafting || !contactId || !templateId} className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg">
                {drafting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Wand2 className="w-4 h-4 mr-2 text-teal-400" />}
                Generate Draft
              </Button>
            </CardContent>
          </Card>

          {/* Editor Panel */}
          <Card className="lg:col-span-8 border-slate-200 shadow-md rounded-2xl bg-white overflow-hidden flex flex-col min-h-[600px]">
            <div className="bg-slate-50 border-b border-slate-100 p-4 flex justify-between items-center">
              <h3 className="font-semibold text-slate-800">Preview & Edit</h3>
              {mode === "informal" ? (
                <Button onClick={handleSend} disabled={sending || !draftBody} size="sm" className="bg-primary hover:bg-teal-500 rounded-lg text-white shadow-md shadow-primary/20">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                  Send Email
                </Button>
              ) : (
                <Button onClick={handleDownloadLetter} disabled={downloading || !draftBody} size="sm" className="bg-slate-900 hover:bg-slate-800 rounded-lg text-white shadow-md">
                  {downloading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
                  Download DOCX
                </Button>
              )}
            </div>
            <CardContent className="p-0 flex-1 flex flex-col">
              {!draftBody && !drafting ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12 text-center">
                  <Wand2 className="w-12 h-12 mb-4 text-slate-200" />
                  <p className="font-medium text-slate-500 text-lg">AI Canvas Ready</p>
                  <p className="text-sm mt-1">Select a contact and template, then generate to see the magic.</p>
                </div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col p-6 space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">Subject</label>
                    <Input 
                      value={draftSubject} 
                      onChange={(e) => setDraftSubject(e.target.value)} 
                      className="text-lg font-medium border-0 border-b border-slate-200 rounded-none px-0 focus-visible:ring-0 focus-visible:border-primary bg-transparent"
                      placeholder="Email Subject"
                    />
                  </div>
                  <div className="flex-1 space-y-1 flex flex-col">
                    <label className="text-xs font-semibold text-slate-500 uppercase">Message Body</label>
                    <Textarea 
                      value={draftBody} 
                      onChange={(e) => setDraftBody(e.target.value)} 
                      className="flex-1 border-slate-200 rounded-xl bg-slate-50 p-4 text-slate-700 leading-relaxed resize-none focus-visible:ring-1 focus-visible:ring-primary/30"
                    />
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </div>
      </Tabs>
    </div>
  );
}
