import { useState } from "react";
import { useListContacts, useDiscoverySearch, useCreateOrganisation, useCreateContact, type DiscoveryCandidate } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Search, Plus, Loader2, Link as LinkIcon, Building2, UserCircle, ArrowRight, Mail } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Leads() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  // All Leads Tab Data
  const { data: contacts, isLoading: loadingContacts } = useListContacts();

  // Discovery Tab Data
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
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error adding lead", description: err.message });
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Lead Finder</h1>
          <p className="text-slate-500 mt-1">Manage and discover research and clinical contacts.</p>
        </div>
        <Button className="bg-primary hover:bg-primary/90 text-white rounded-xl shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4 mr-2" /> Add Manual Lead
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="bg-slate-200/50 p-1 rounded-xl w-fit mb-6">
          <TabsTrigger value="all" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">All Leads</TabsTrigger>
          <TabsTrigger value="discovery" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">AI Discovery</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="flex-1 mt-0">
          <Card className="h-full border-slate-200 shadow-md rounded-2xl overflow-hidden">
            <div className="overflow-x-auto h-full">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-4">Organisation</th>
                    <th className="px-6 py-4">Contact</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Next Follow-up</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {loadingContacts ? (
                    <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" /></td></tr>
                  ) : !contacts?.length ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">No leads found.</td></tr>
                  ) : (
                    contacts.map((contact) => (
                      <tr key={contact.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-800">{contact.orgName}</div>
                          <div className="text-xs text-slate-500 capitalize">{contact.orgCategory}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-700">{contact.name}</div>
                          <div className="text-xs text-slate-500">{contact.role || "No role"} • {contact.email || "No email"}</div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="secondary" className="capitalize bg-slate-100 text-slate-700">
                            {contact.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-slate-500">
                          {contact.nextFollowupDate ? new Date(contact.nextFollowupDate).toLocaleDateString() : "-"}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/thread/${contact.id}`}>
                            <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10 rounded-lg">
                              View Thread <ArrowRight className="w-4 h-4 ml-1" />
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
                          <div className="flex items-center text-sm text-slate-600"><LinkIcon className="w-4 h-4 mr-2 text-slate-400" /> <a href={c.website} target="_blank" rel="noreferrer" className="hover:text-primary truncate">{c.website}</a></div>
                        )}
                        {c.suggestedContactName && (
                          <div className="flex items-center text-sm text-slate-600"><UserCircle className="w-4 h-4 mr-2 text-slate-400" /> <span className="truncate">{c.suggestedContactName} {c.suggestedContactRole ? `(${c.suggestedContactRole})` : ''}</span></div>
                        )}
                        {c.suggestedEmail && (
                          <div className="flex items-center text-sm text-slate-600"><Mail className="w-4 h-4 mr-2 text-slate-400" /> <span className="truncate font-medium">{c.suggestedEmail}</span></div>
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
