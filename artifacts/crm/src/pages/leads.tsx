import { useState, useMemo } from "react";
import { useListContacts, useDiscoverySearch, useCreateOrganisation, useCreateContact, type DiscoveryCandidate } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Search, Loader2, Link as LinkIcon, UserCircle, ArrowRight, Mail, Phone, Linkedin, ChevronUp, ChevronDown, ChevronsUpDown, Plus } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

type SortField = "org" | "contact" | "status" | "followup";
type SortDir = "asc" | "desc";

const STATUS_ORDER: Record<string, number> = {
  identified: 0,
  contacted: 1,
  responded: 2,
  in_discussion: 3,
  closed_won: 4,
  closed_lost: 5,
};

const STATUS_COLORS: Record<string, string> = {
  identified: "bg-slate-100 text-slate-700",
  contacted: "bg-blue-100 text-blue-700",
  responded: "bg-yellow-100 text-yellow-700",
  in_discussion: "bg-purple-100 text-purple-700",
  closed_won: "bg-green-100 text-green-700",
  closed_lost: "bg-red-100 text-red-700",
};

export default function Leads() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortField, setSortField] = useState<SortField>("org");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const { toast } = useToast();

  const { data: contacts, isLoading: loadingContacts } = useListContacts();

  const { mutate: searchDiscovery, data: candidates, isPending: searching } = useDiscoverySearch({
    mutation: {
      onError: (e) => toast({ variant: "destructive", title: "Search failed", description: e.message })
    }
  });

  const { mutateAsync: createOrg } = useCreateOrganisation();
  const { mutateAsync: createContact } = useCreateContact();

  const handleDiscoverySearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;
    searchDiscovery({ data: { query: searchQuery } });
  };

  const handleAddCandidate = async (candidate: DiscoveryCandidate) => {
    try {
      let orgId = candidate.existingOrgId;
      if (!orgId) {
        const org = await createOrg({
          data: {
            name: candidate.name,
            category: candidate.suggestedCategory,
            website: candidate.website,
            notes: candidate.description
          }
        });
        orgId = org.id;
      }

      await createContact({
        data: {
          orgId,
          name: candidate.suggestedContactName || "Unknown Contact",
          role: candidate.suggestedContactRole,
          email: candidate.suggestedEmail,
          status: "identified"
        }
      });

      toast({ title: "Success", description: `${candidate.name} added to leads.` });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast({ variant: "destructive", title: "Error adding lead", description: msg });
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronsUpDown className="w-3.5 h-3.5 ml-1 opacity-40" />;
    return sortDir === "asc"
      ? <ChevronUp className="w-3.5 h-3.5 ml-1 text-primary" />
      : <ChevronDown className="w-3.5 h-3.5 ml-1 text-primary" />;
  };

  const filteredContacts = useMemo(() => {
    if (!contacts) return [];
    let result = contacts;

    if (filterStatus !== "all") {
      result = result.filter((c) => c.status === filterStatus);
    }
    if (filterCategory !== "all") {
      result = result.filter((c) => c.orgCategory === filterCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        (c.orgName ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.role ?? "").toLowerCase().includes(q)
      );
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortField === "org") cmp = (a.orgName ?? "").localeCompare(b.orgName ?? "");
      else if (sortField === "contact") cmp = a.name.localeCompare(b.name);
      else if (sortField === "status") cmp = (STATUS_ORDER[a.status] ?? 0) - (STATUS_ORDER[b.status] ?? 0);
      else if (sortField === "followup") {
        const da = a.nextFollowupDate ? new Date(a.nextFollowupDate).getTime() : Infinity;
        const db = b.nextFollowupDate ? new Date(b.nextFollowupDate).getTime() : Infinity;
        cmp = da - db;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [contacts, filterStatus, filterCategory, searchQuery, sortField, sortDir]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Lead Finder</h1>
          <p className="text-slate-500 mt-1">Manage and discover research and clinical contacts.</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="bg-slate-200/50 p-1 rounded-xl w-fit mb-6">
          <TabsTrigger value="all" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">All Leads</TabsTrigger>
          <TabsTrigger value="discovery" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">AI Discovery</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="flex-1 mt-0 flex flex-col gap-4">
          {/* Filter / search bar */}
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, org, email, role..."
                className="pl-9 h-10 rounded-xl bg-white border-slate-200"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Statuses</option>
              <option value="identified">Identified</option>
              <option value="contacted">Contacted</option>
              <option value="responded">Responded</option>
              <option value="in_discussion">In Discussion</option>
              <option value="closed_won">Closed Won</option>
              <option value="closed_lost">Closed Lost</option>
            </select>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Categories</option>
              <option value="hospital">Hospital</option>
              <option value="lab">Lab</option>
              <option value="research">Research</option>
              <option value="government">Government</option>
            </select>
            <span className="text-sm text-slate-400 ml-auto">{filteredContacts.length} contact{filteredContacts.length !== 1 ? "s" : ""}</span>
          </div>

          <Card className="border-slate-200 shadow-md rounded-2xl overflow-hidden flex-1">
            <div className="overflow-x-auto h-full">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => toggleSort("org")}>
                      <span className="inline-flex items-center">Organisation <SortIcon field="org" /></span>
                    </th>
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => toggleSort("contact")}>
                      <span className="inline-flex items-center">Contact <SortIcon field="contact" /></span>
                    </th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">LinkedIn</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => toggleSort("status")}>
                      <span className="inline-flex items-center">Status <SortIcon field="status" /></span>
                    </th>
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => toggleSort("followup")}>
                      <span className="inline-flex items-center">Next Follow-up <SortIcon field="followup" /></span>
                    </th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {loadingContacts ? (
                    <tr><td colSpan={10} className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" /></td></tr>
                  ) : !filteredContacts.length ? (
                    <tr><td colSpan={10} className="p-8 text-center text-slate-500">No leads match the current filters.</td></tr>
                  ) : (
                    filteredContacts.map((contact) => (
                      <tr key={contact.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800 leading-tight">{contact.orgName}</div>
                          <div className="text-xs text-slate-400 capitalize mt-0.5">{contact.orgCategory}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-700 leading-tight">{contact.name}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{contact.role || "—"}</div>
                        </td>
                        <td className="px-4 py-3">
                          {contact.email ? (
                            <a href={`mailto:${contact.email}`} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                              <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="truncate max-w-[160px]">{contact.email}</span>
                            </a>
                          ) : <span className="text-xs text-slate-400">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          {contact.phone ? (
                            <a href={`tel:${contact.phone}`} className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-primary">
                              <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{contact.phone}</span>
                            </a>
                          ) : <span className="text-xs text-slate-400">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          {contact.linkedinUrl ? (
                            <a href={contact.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline">
                              <Linkedin className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="truncate max-w-[120px]">Profile</span>
                            </a>
                          ) : <span className="text-xs text-slate-400">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          {contact.assignedUserName ? (
                            <span className="text-xs text-slate-600">{contact.assignedUserName}</span>
                          ) : <span className="text-xs text-slate-400">Unassigned</span>}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={`capitalize text-xs ${STATUS_COLORS[contact.status] ?? "bg-slate-100 text-slate-700"}`}>
                            {contact.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {contact.nextFollowupDate ? new Date(contact.nextFollowupDate).toLocaleDateString("en-IN") : "—"}
                        </td>
                        <td className="px-4 py-3 max-w-[160px]">
                          <span className="text-xs text-slate-400 line-clamp-2">{contact.notes || "—"}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/thread/${contact.id}`}>
                            <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10 rounded-lg h-8 px-2 text-xs">
                              Thread <ArrowRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="discovery" className="flex-1 mt-0 flex flex-col">
          <Card className="border-slate-200 shadow-md rounded-2xl mb-6 bg-white overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 to-sidebar p-8">
              <h2 className="text-2xl font-display font-bold text-white mb-2">Discover New Leads</h2>
              <p className="text-slate-300 mb-6 max-w-2xl">Enter a search query to scan the web for potential data partnerships. AI will identify organisations and find contact details.</p>
              <form onSubmit={handleDiscoverySearch} className="flex gap-4 max-w-3xl">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. 'top cancer research hospitals in Mumbai'"
                    className="w-full h-14 pl-12 pr-4 rounded-xl border-none bg-white shadow-inner text-base"
                  />
                </div>
                <Button type="submit" disabled={searching} className="h-14 px-8 rounded-xl bg-primary hover:bg-teal-500 text-white shadow-lg shadow-primary/30 text-base font-semibold">
                  {searching ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Search className="w-5 h-5 mr-2" />}
                  Search AI
                </Button>
              </form>
            </div>
          </Card>

          {candidates && candidates.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-6">
              {candidates.map((c, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="h-full flex flex-col border-slate-200 hover:border-primary/30 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 rounded-2xl bg-white">
                    <CardContent className="p-6 flex flex-col h-full">
                      <div className="flex justify-between items-start mb-4">
                        <Badge className="bg-slate-100 text-slate-600 capitalize hover:bg-slate-200">{c.suggestedCategory}</Badge>
                        {c.isDuplicate && <Badge variant="destructive" className="bg-red-100 text-red-700">Duplicate</Badge>}
                      </div>
                      <h3 className="font-display font-bold text-lg text-slate-900 mb-2 line-clamp-2">{c.name}</h3>
                      <p className="text-sm text-slate-500 line-clamp-3 mb-4 flex-1">{c.description}</p>

                      <div className="space-y-2 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                        {c.website && (
                          <div className="flex items-center text-sm text-slate-600"><LinkIcon className="w-4 h-4 mr-2 text-slate-400 flex-shrink-0" /> <a href={c.website} target="_blank" rel="noreferrer" className="hover:text-primary truncate">{c.website}</a></div>
                        )}
                        {c.suggestedContactName && (
                          <div className="flex items-center text-sm text-slate-600"><UserCircle className="w-4 h-4 mr-2 text-slate-400 flex-shrink-0" /> <span className="truncate">{c.suggestedContactName}{c.suggestedContactRole ? ` (${c.suggestedContactRole})` : ""}</span></div>
                        )}
                        {c.suggestedEmail && (
                          <div className="flex items-center text-sm text-slate-600"><Mail className="w-4 h-4 mr-2 text-slate-400 flex-shrink-0" /> <span className="truncate font-medium">{c.suggestedEmail}</span></div>
                        )}
                      </div>

                      <Button
                        onClick={() => handleAddCandidate(c)}
                        disabled={c.isDuplicate}
                        variant={c.isDuplicate ? "outline" : "default"}
                        className={`w-full rounded-xl ${!c.isDuplicate && "bg-slate-900 hover:bg-primary text-white shadow-md transition-colors"}`}
                      >
                        <Plus className="w-4 h-4 mr-2" /> Add to Leads
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
