import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  useListUsers, useGetApiStatus, useListTemplates, useGetFollowupConfig,
  useCreateUser, useUpdateUser, useDeleteUser, useUpdateFollowupConfig,
  useCreateTemplate, useUpdateTemplate, useDeleteTemplate,
  useGetUsersActivity,
  type CreateUserRequest, type UpdateFollowupConfigRequestConfigsItem,
  type UpdateFollowupConfigRequestConfigsItemTrack,
  type CreateTemplateRequest, type Template, type CreateTemplateRequestTrack,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Download, CheckCircle2, XCircle, Plus, Trash2, Edit2, Mail, Phone, Calendar, MessageSquare, FileText, UserCheck, UserX, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useCallback } from "react";

type RoleValue = "master" | "editor" | "viewer";
type ModeValue = "informal" | "formal";

function activityIcon(type: string) {
  if (type === "email_sent" || type === "email_received") return <Mail className="w-4 h-4 text-blue-500" />;
  if (type === "call") return <Phone className="w-4 h-4 text-green-500" />;
  if (type === "meeting") return <Calendar className="w-4 h-4 text-purple-500" />;
  if (type === "letter_sent") return <FileText className="w-4 h-4 text-orange-500" />;
  return <MessageSquare className="w-4 h-4 text-slate-400" />;
}

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);

  // User management state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<RoleValue>("viewer");
  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [editRole, setEditRole] = useState<RoleValue>("viewer");

  // Template management state
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [tplName, setTplName] = useState("");
  const [tplTrack, setTplTrack] = useState<CreateTemplateRequestTrack>("all");
  const [tplMode, setTplMode] = useState<ModeValue>("informal");
  const [tplSubject, setTplSubject] = useState("");
  const [tplBody, setTplBody] = useState("");

  // Follow-up config state
  const [configEdits, setConfigEdits] = useState<Record<string, number>>({});

  // Access requests state
  type AccessRequest = {
    id: number;
    name: string;
    personalEmail: string;
    workEmail: string | null;
    requestedRole: string;
    organization: string | null;
    reason: string | null;
    status: string;
    createdAt: string;
  };
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  const fetchAccessRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/access-requests`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json() as AccessRequest[];
        setAccessRequests(data);
      }
    } catch (err) {
      console.error("Failed to fetch access requests", err);
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    void fetchAccessRequests();
  }, [fetchAccessRequests]);

  const reviewRequest = async (id: number, action: "approve" | "deny") => {
    setReviewingId(id);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/access-requests/${id}/review`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        toast({ title: action === "approve" ? "Request approved" : "Request denied", description: action === "approve" ? "User credentials sent to their email." : "User notified by email." });
        void fetchAccessRequests();
      } else {
        const err = await res.json() as { message?: string };
        toast({ variant: "destructive", title: "Error", description: err.message ?? "Failed to review request" });
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to review request" });
    } finally {
      setReviewingId(null);
    }
  };

  // Data fetching
  const { data: users, isLoading: loadingUsers, refetch: refetchUsers } = useListUsers();
  const { data: apiStatus } = useGetApiStatus();
  const { data: templates, refetch: refetchTemplates } = useListTemplates();
  const { data: followupConfigs, refetch: refetchConfig } = useGetFollowupConfig();
  const { data: activityItems, isLoading: loadingActivity } = useGetUsersActivity();

  // User mutations
  const { mutate: createUser, isPending: creating } = useCreateUser({
    mutation: {
      onSuccess: () => {
        toast({ title: "User created" });
        setCreateOpen(false);
        setNewName(""); setNewEmail(""); setNewPassword(""); setNewRole("viewer");
        refetchUsers();
      },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Create failed", description: e.message })
    }
  });

  const { mutate: updateUser } = useUpdateUser({
    mutation: {
      onSuccess: () => { toast({ title: "Role updated" }); setEditUserId(null); refetchUsers(); },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Update failed", description: e.message })
    }
  });

  const { mutate: deleteUser } = useDeleteUser({
    mutation: {
      onSuccess: () => { toast({ title: "User deleted" }); refetchUsers(); },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Delete failed", description: e.message })
    }
  });

  // Template mutations
  const { mutate: createTemplate, isPending: creatingTemplate } = useCreateTemplate({
    mutation: {
      onSuccess: () => {
        toast({ title: "Template created" });
        closeTemplateDialog();
        refetchTemplates();
      },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Create failed", description: e.message })
    }
  });

  const { mutate: updateTemplate, isPending: updatingTemplate } = useUpdateTemplate({
    mutation: {
      onSuccess: () => {
        toast({ title: "Template updated" });
        closeTemplateDialog();
        refetchTemplates();
      },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Update failed", description: e.message })
    }
  });

  const { mutate: deleteTemplate } = useDeleteTemplate({
    mutation: {
      onSuccess: () => { toast({ title: "Template deleted" }); refetchTemplates(); },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Delete failed", description: e.message })
    }
  });

  // Follow-up config mutation
  const { mutate: updateFollowup, isPending: savingConfig } = useUpdateFollowupConfig({
    mutation: {
      onSuccess: () => { toast({ title: "Follow-up intervals saved" }); setConfigEdits({}); refetchConfig(); },
      onError: (e: { message?: string }) => toast({ variant: "destructive", title: "Save failed", description: e.message })
    }
  });

  if (user?.role !== "master") {
    return <div className="p-8 text-center text-red-500">Unauthorized. Master role required.</div>;
  }

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/export/leads", { credentials: "include" });
      if (!res.ok) throw new Error("Export failed");
      const csv = await res.text();
      const blob = new Blob([csv], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `leads_export_${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast({ variant: "destructive", title: "Export failed", description: msg });
    } finally {
      setExporting(false);
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const data: CreateUserRequest = { name: newName, email: newEmail, password: newPassword, role: newRole };
    createUser({ data });
  };

  const handleSaveConfig = () => {
    const configs: UpdateFollowupConfigRequestConfigsItem[] = Object.entries(configEdits).map(([track, days]) => ({
      track: track as UpdateFollowupConfigRequestConfigsItemTrack,
      defaultIntervalDays: days
    }));
    if (configs.length === 0) { toast({ title: "No changes to save" }); return; }
    updateFollowup({ data: { configs } });
  };

  function openCreateTemplate() {
    setEditingTemplate(null);
    setTplName(""); setTplTrack("all" as CreateTemplateRequestTrack); setTplMode("informal"); setTplSubject(""); setTplBody("");
    setTemplateDialogOpen(true);
  }

  function openEditTemplate(t: Template) {
    setEditingTemplate(t);
    setTplName(t.name);
    setTplTrack(t.track as CreateTemplateRequestTrack);
    setTplMode(t.mode as ModeValue);
    setTplSubject(t.subjectTemplate ?? "");
    setTplBody(t.bodyTemplate);
    setTemplateDialogOpen(true);
  }

  function closeTemplateDialog() {
    setTemplateDialogOpen(false);
    setEditingTemplate(null);
  }

  function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    const data: CreateTemplateRequest = {
      name: tplName,
      track: tplTrack,
      mode: tplMode as CreateTemplateRequest["mode"],
      subjectTemplate: tplSubject || undefined,
      bodyTemplate: tplBody,
      variablesList: [],
    };
    if (editingTemplate) {
      updateTemplate({ id: editingTemplate.id, data });
    } else {
      createTemplate({ data });
    }
  }

  const StatusIcon = ({ ok }: { ok?: boolean }) =>
    ok ? <CheckCircle2 className="w-5 h-5 text-teal-500" /> : <XCircle className="w-5 h-5 text-red-500" />;

  const userCount = users?.length ?? 0;

  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-slate-900">Admin Settings</h1>
        <p className="text-slate-500 mt-1">Manage users, templates, follow-up config, and API integrations.</p>
      </div>

      <Tabs defaultValue="users" className="flex-1 flex flex-col">
        <TabsList className="bg-slate-200/50 p-1 rounded-xl w-fit mb-6 flex-wrap gap-1">
          <TabsTrigger value="users" className="rounded-lg px-5 data-[state=active]:bg-white data-[state=active]:shadow-sm">Users</TabsTrigger>
          <TabsTrigger value="templates" className="rounded-lg px-5 data-[state=active]:bg-white data-[state=active]:shadow-sm">Templates</TabsTrigger>
          <TabsTrigger value="followup" className="rounded-lg px-5 data-[state=active]:bg-white data-[state=active]:shadow-sm">Follow-up Config</TabsTrigger>
          <TabsTrigger value="activity" className="rounded-lg px-5 data-[state=active]:bg-white data-[state=active]:shadow-sm">Team Activity</TabsTrigger>
          <TabsTrigger value="system" className="rounded-lg px-5 data-[state=active]:bg-white data-[state=active]:shadow-sm">System & APIs</TabsTrigger>
          <TabsTrigger value="access" className="rounded-lg px-5 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Access Requests
            {accessRequests.filter(r => r.status === "pending").length > 0 && (
              <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold bg-[#f5a623] text-white rounded-full">
                {accessRequests.filter(r => r.status === "pending").length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="mt-0">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <h3 className="font-semibold text-slate-800">Team Members</h3>
                <p className="text-xs text-slate-500 mt-0.5">{userCount}/5 users — max 5 seats</p>
              </div>
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" disabled={userCount >= 5} className="bg-primary hover:bg-teal-600 text-white rounded-xl">
                    <Plus className="w-4 h-4 mr-1.5" /> Add User
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[420px] rounded-2xl p-6">
                  <DialogHeader>
                    <DialogTitle className="font-display text-xl">Add Team Member</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateUser} className="space-y-4 mt-4">
                    <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full Name" required className="rounded-xl h-11 bg-slate-50" />
                    <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email Address" required className="rounded-xl h-11 bg-slate-50" />
                    <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Temporary Password" required className="rounded-xl h-11 bg-slate-50" />
                    <select value={newRole} onChange={(e) => setNewRole(e.target.value as RoleValue)} className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-primary/20">
                      <option value="viewer">Viewer — read only</option>
                      <option value="editor">Editor — can send/log</option>
                      <option value="master">Master — full admin</option>
                    </select>
                    <div className="flex justify-end gap-3 pt-2">
                      <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} className="rounded-xl">Cancel</Button>
                      <Button type="submit" disabled={creating} className="bg-primary hover:bg-teal-600 text-white rounded-xl">
                        {creating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Create User
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Email</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Created</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingUsers ? (
                    <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400"/></td></tr>
                  ) : users?.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-medium text-slate-800">{u.name}</td>
                      <td className="px-6 py-4 text-slate-600">{u.email}</td>
                      <td className="px-6 py-4">
                        {editUserId === u.id ? (
                          <div className="flex items-center gap-2">
                            <select value={editRole} onChange={(e) => setEditRole(e.target.value as RoleValue)} className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-sm outline-none">
                              <option value="viewer">viewer</option>
                              <option value="editor">editor</option>
                              <option value="master">master</option>
                            </select>
                            <Button size="sm" onClick={() => updateUser({ id: u.id, data: { role: editRole } })} className="h-8 text-xs bg-primary hover:bg-teal-600 text-white rounded-lg px-2">Save</Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditUserId(null)} className="h-8 text-xs rounded-lg px-2">Cancel</Button>
                          </div>
                        ) : (
                          <Badge variant="outline" className="capitalize bg-slate-100">{u.role}</Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setEditUserId(u.id); setEditRole(u.role as RoleValue); }} className="rounded-lg h-8 px-2 text-slate-500 hover:text-primary">
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          {u.id !== user?.id && (
                            <Button variant="ghost" size="sm" onClick={() => deleteUser({ id: u.id })} className="rounded-lg h-8 px-2 text-slate-500 hover:text-red-500">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="mt-0">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-slate-500">Manage email and letter templates used in outreach.</p>
            <Button onClick={openCreateTemplate} size="sm" className="bg-primary hover:bg-teal-600 text-white rounded-xl">
              <Plus className="w-4 h-4 mr-1.5" /> New Template
            </Button>
          </div>

          <Dialog open={templateDialogOpen} onOpenChange={(open) => { if (!open) closeTemplateDialog(); }}>
            <DialogContent className="sm:max-w-[520px] rounded-2xl p-6">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">{editingTemplate ? "Edit Template" : "New Template"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSaveTemplate} className="space-y-4 mt-4">
                <Input value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Template name" required className="rounded-xl h-11 bg-slate-50" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Track</label>
                    <select value={tplTrack} onChange={(e) => setTplTrack(e.target.value as CreateTemplateRequestTrack)} className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none">
                      <option value="all">All</option>
                      <option value="clinical_lab">Hospital / Lab</option>
                      <option value="research">Research</option>
                      <option value="government">Government</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Mode</label>
                    <select value={tplMode} onChange={(e) => setTplMode(e.target.value as ModeValue)} className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none">
                      <option value="informal">Informal (email)</option>
                      <option value="formal">Formal (letter)</option>
                    </select>
                  </div>
                </div>
                <Input value={tplSubject} onChange={(e) => setTplSubject(e.target.value)} placeholder="Subject line (optional)" className="rounded-xl h-11 bg-slate-50" />
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Body — use {"{{name}}"}, {"{{org}}"}, {"{{role}}"} as placeholders</label>
                  <textarea
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                    required
                    rows={8}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-primary/20 resize-y"
                    placeholder="Dear {{name}},&#10;&#10;We are reaching out from PrognosAI..."
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={closeTemplateDialog} className="rounded-xl">Cancel</Button>
                  <Button type="submit" disabled={creatingTemplate || updatingTemplate} className="bg-primary hover:bg-teal-600 text-white rounded-xl">
                    {(creatingTemplate || updatingTemplate) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {editingTemplate ? "Save Changes" : "Create Template"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates?.map((t) => (
              <Card key={t.id} className="border-slate-200 shadow-sm hover:shadow-md transition-all rounded-2xl bg-white">
                <CardHeader className="p-5 pb-2">
                  <div className="flex justify-between items-start mb-2">
                    <Badge className="bg-primary/10 text-primary capitalize hover:bg-primary/20">{t.track}</Badge>
                    <Badge variant="outline" className="capitalize border-slate-200 text-slate-500">{t.mode}</Badge>
                  </div>
                  <CardTitle className="text-lg font-display text-slate-800">{t.name}</CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  {t.subjectTemplate && (
                    <p className="text-xs text-slate-500 mb-2 font-medium">Subject: {t.subjectTemplate}</p>
                  )}
                  <p className="text-xs text-slate-400 line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-100">{t.bodyTemplate}</p>
                  <div className="flex justify-end gap-2 mt-3">
                    <Button variant="ghost" size="sm" onClick={() => openEditTemplate(t)} className="rounded-lg h-8 px-2 text-slate-500 hover:text-primary">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => deleteTemplate({ id: t.id })} className="rounded-lg h-8 px-2 text-slate-500 hover:text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Follow-up Config Tab */}
        <TabsContent value="followup" className="mt-0">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50 pb-4">
              <CardTitle className="text-lg font-display text-slate-800">Follow-up Intervals by Track</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <p className="text-sm text-slate-500 mb-6">Configure how many days to wait before following up with contacts in each partnership track.</p>
              <div className="space-y-4">
                {followupConfigs?.map((cfg) => (
                  <div key={cfg.track} className="flex items-center gap-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800 capitalize">{cfg.track.replace("_", " ")}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Current: {cfg.defaultIntervalDays} days</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Input
                        type="number"
                        min={1} max={365}
                        className="w-24 h-9 rounded-lg text-center"
                        defaultValue={cfg.defaultIntervalDays}
                        onChange={(e) => setConfigEdits((prev) => ({ ...prev, [cfg.track]: parseInt(e.target.value, 10) || cfg.defaultIntervalDays }))}
                      />
                      <span className="text-sm text-slate-500">days</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end mt-6">
                <Button onClick={handleSaveConfig} disabled={savingConfig} className="bg-primary hover:bg-teal-600 text-white rounded-xl">
                  {savingConfig && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save Intervals
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team Activity Tab */}
        <TabsContent value="activity" className="mt-0">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50 pb-4">
              <CardTitle className="text-lg font-display text-slate-800">All Team Activity</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loadingActivity ? (
                <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
              ) : !activityItems?.length ? (
                <div className="p-8 text-center text-slate-400 text-sm">No activity logged yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activityItems.map((item) => (
                    <div key={item.id} className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50/50">
                      <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                        {activityIcon(item.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-slate-800 text-sm">{item.userName}</span>
                          <Badge variant="outline" className="text-xs capitalize border-slate-200">{item.type.replace("_", " ")}</Badge>
                        </div>
                        <p className="text-sm text-slate-600 mt-0.5">{item.description}</p>
                        {(item.contactName || item.orgName) && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            {[item.contactName, item.orgName].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 flex-shrink-0 mt-0.5">
                        {new Date(item.timestamp).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* System & APIs Tab */}
        <TabsContent value="system" className="mt-0 space-y-6">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50 pb-4">
              <CardTitle className="text-lg font-display text-slate-800">API Integrations Status</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-medium text-slate-700">Gemini AI (Drafts)</span>
                  <StatusIcon ok={apiStatus?.gemini} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-medium text-slate-700">Hunter.io</span>
                  <StatusIcon ok={apiStatus?.hunterIo} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-medium text-slate-700">SMTP Hostinger</span>
                  <StatusIcon ok={apiStatus?.smtpConfigured} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-md rounded-2xl bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50 pb-4">
              <CardTitle className="text-lg font-display text-slate-800">Data Management</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-slate-800">Export Leads Database</h4>
                  <p className="text-sm text-slate-500 mt-1">Download a full CSV of all organisations, contacts, and statuses.</p>
                </div>
                <Button onClick={handleExport} disabled={exporting} className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-md">
                  {exporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                  Export CSV
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Access Requests Tab */}
        <TabsContent value="access" className="mt-0">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white overflow-hidden">
            <CardHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between">
              <CardTitle className="font-semibold text-slate-800 text-base">Access Requests</CardTitle>
              <Button variant="outline" size="sm" onClick={() => void fetchAccessRequests()} disabled={loadingRequests} className="rounded-lg h-8 text-xs">
                {loadingRequests ? <Loader2 className="w-3 h-3 animate-spin" /> : "Refresh"}
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {loadingRequests ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                </div>
              ) : accessRequests.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <UserCheck className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="text-sm">No access requests yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-xs text-slate-500 uppercase tracking-wide">
                        <th className="px-6 py-3">Name</th>
                        <th className="px-6 py-3">Email</th>
                        <th className="px-6 py-3">Role</th>
                        <th className="px-6 py-3">Org</th>
                        <th className="px-6 py-3">Reason</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accessRequests.map((req) => (
                        <tr key={req.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-medium text-slate-800">{req.name}</td>
                          <td className="px-6 py-4 text-slate-600 text-xs">
                            <div>{req.personalEmail}</div>
                            {req.workEmail && <div className="text-slate-400">{req.workEmail}</div>}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="outline" className="capitalize text-xs border-slate-200 text-slate-600">{req.requestedRole}</Badge>
                          </td>
                          <td className="px-6 py-4 text-slate-500 text-xs">{req.organization ?? "—"}</td>
                          <td className="px-6 py-4 text-slate-500 text-xs max-w-[160px] truncate" title={req.reason ?? ""}>{req.reason ?? "—"}</td>
                          <td className="px-6 py-4">
                            {req.status === "pending" && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 px-2 py-1 rounded-full">
                                <Clock className="w-3 h-3" />Pending
                              </span>
                            )}
                            {req.status === "approved" && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 border border-green-200 px-2 py-1 rounded-full">
                                <CheckCircle2 className="w-3 h-3" />Approved
                              </span>
                            )}
                            {req.status === "denied" && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 border border-red-200 px-2 py-1 rounded-full">
                                <XCircle className="w-3 h-3" />Denied
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {req.status === "pending" ? (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => void reviewRequest(req.id, "approve")}
                                  disabled={reviewingId === req.id}
                                  className="h-8 px-3 text-xs rounded-lg bg-green-600 hover:bg-green-700 text-white"
                                >
                                  {reviewingId === req.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <><UserCheck className="w-3 h-3 mr-1" />Approve</>}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void reviewRequest(req.id, "deny")}
                                  disabled={reviewingId === req.id}
                                  className="h-8 px-3 text-xs rounded-lg border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  {reviewingId === req.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <><UserX className="w-3 h-3 mr-1" />Deny</>}
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">Reviewed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
