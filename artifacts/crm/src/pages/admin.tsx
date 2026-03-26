import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useListUsers, useGetApiStatus, useListTemplates } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Download, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  const { data: users, isLoading: loadingUsers } = useListUsers();
  const { data: apiStatus } = useGetApiStatus();
  const { data: templates } = useListTemplates();

  if (user?.role !== "master") {
    return <div className="p-8 text-center text-red-500">Unauthorized. Master role required.</div>;
  }

  const handleExport = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem("crm_token");
      const res = await fetch("/api/export/leads", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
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

  const StatusIcon = ({ ok }: { ok?: boolean }) =>
    ok ? <CheckCircle2 className="w-5 h-5 text-teal-500" /> : <XCircle className="w-5 h-5 text-red-500" />;

  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-slate-900">Admin Settings</h1>
        <p className="text-slate-500 mt-1">Manage users, system config, and API integrations.</p>
      </div>

      <Tabs defaultValue="users" className="flex-1 flex flex-col">
        <TabsList className="bg-slate-200/50 p-1 rounded-xl w-fit mb-6">
          <TabsTrigger value="users" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Users</TabsTrigger>
          <TabsTrigger value="templates" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Templates</TabsTrigger>
          <TabsTrigger value="system" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">System & APIs</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-0">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Email</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingUsers ? (
                    <tr><td colSpan={4} className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400"/></td></tr>
                  ) : (
                    users?.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 font-medium text-slate-800">{u.name}</td>
                        <td className="px-6 py-4 text-slate-600">{u.email}</td>
                        <td className="px-6 py-4"><Badge variant="outline" className="capitalize bg-slate-100">{u.role}</Badge></td>
                        <td className="px-6 py-4 text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="mt-0">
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
                  <p className="text-xs text-slate-400 mt-2 line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-100">{t.bodyTemplate}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="system" className="mt-0 space-y-6">
          <Card className="border-slate-200 shadow-md rounded-2xl bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50 pb-4">
              <CardTitle className="text-lg font-display text-slate-800">API Integrations Status</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-medium text-slate-700">Claude AI</span>
                  <StatusIcon ok={apiStatus?.anthropic} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-medium text-slate-700">Gemini AI</span>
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
      </Tabs>
    </div>
  );
}
