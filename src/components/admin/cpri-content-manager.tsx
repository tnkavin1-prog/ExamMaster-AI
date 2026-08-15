// ============================================================================
// CPRI GA Engine - Admin Content Manager
// Modules, topics, knowledge points, questions, current affairs.
// ============================================================================

"use client";

import { useState } from "react";
import { Plus, Save, Trash2, FileText, ListChecks, Newspaper } from "lucide-react";
import {
  saveModule,
  deleteModule,
  saveTopic,
  deleteTopic,
  saveKnowledgePoint,
  setKnowledgePointStatus,
  deleteKnowledgePoint,
  saveQuestion,
  setQuestionStatus,
  deleteQuestion,
  saveCurrentAffair,
  deleteCurrentAffair,
} from "@/server/actions/cpri-admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface AdminModule {
  id: string;
  code: string;
  name: string;
  description: string | null;
  order: number;
  topics: AdminTopic[];
}

interface AdminTopic {
  id: string;
  code: string;
  name: string;
  order: number;
  kps: AdminKP[];
}

interface AdminKP {
  id: string;
  code: string;
  title: string;
  status: string;
  questions: AdminQ[];
}

interface AdminQ {
  id: string;
  text: string;
  verificationStatus: string;
}

export function CpriContentManager({ initialModules }: { initialModules: AdminModule[] }) {
  const [modules, setModules] = useState(initialModules);
  const [activeTab, setActiveTab] = useState<"modules" | "questions" | "ca">("modules");
  const [caCount, setCaCount] = useState(0);

  const refresh = async () => {
    const res = await fetch("/api/cpri/admin?t=" + Date.now());
    if (res.ok) {
      const data = await res.json();
      setModules(data.modules ?? []);
      setCaCount(data.caCount ?? 0);
    }
  };

  const newModule = async () => {
    const res = await saveModule({
      code: `M${modules.length + 1}`,
      name: "New module",
      order: modules.length,
    });
    if (res.ok) {
      toast.success("Module created.");
      refresh();
    } else toast.error(res.error);
  };

  const newTopic = async (moduleId: string) => {
    const m = modules.find((x) => x.id === moduleId);
    const res = await saveTopic({
      moduleId,
      code: `${m?.code ?? "M"}.T${(m?.topics.length ?? 0) + 1}`,
      name: "New topic",
      order: m?.topics.length ?? 0,
    });
    if (res.ok) {
      toast.success("Topic created.");
      refresh();
    } else toast.error(res.error);
  };

  const newKP = async (moduleId: string, topicId?: string) => {
    const res = await saveKnowledgePoint({
      moduleId,
      topicId,
      code: `KP-${Date.now().toString(36)}`,
      title: "New knowledge point",
      coreFact: "Add the core fact here.",
      status: "APPROVED",
    });
    if (res.ok) {
      toast.success("Knowledge point created.");
      refresh();
    } else toast.error(res.error);
  };

  const newQuestion = async (kpId: string) => {
    const res = await saveQuestion({
      knowledgePointId: kpId,
      text: "New question text?",
      options: ["Option A", "Option B", "Option C", "Option D"],
      correctOptionIndex: 0,
      explanation: "",
      difficulty: "MEDIUM",
    });
    if (res.ok) {
      toast.success("Question created.");
      refresh();
    } else toast.error(res.error);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {(
            [
              ["modules", "Modules & content"],
              ["questions", "Question review"],
              ["ca", "Current affairs"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {activeTab === "modules" && (
          <Button size="sm" onClick={newModule}>
            <Plus className="mr-1 h-4 w-4" /> New module
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={refresh}>
          Refresh
        </Button>
      </div>

      {activeTab === "modules" && (
        <div className="space-y-3">
          {modules.map((m) => (
            <Card key={m.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Input defaultValue={m.name} className="max-w-xs" />
                  <Input defaultValue={m.code} className="w-20" />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await saveModule({
                        id: m.id,
                        code: (document.querySelector(`[data-code-${m.id}]`) as HTMLInputElement)?.value ?? m.code,
                        name: (document.querySelector(`[data-name-${m.id}]`) as HTMLInputElement)?.value ?? m.name,
                        order: m.order,
                      });
                      toast.success("Module saved.");
                      refresh();
                    }}
                  >
                    <Save className="mr-1 h-3.5 w-3.5" /> Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-500"
                    onClick={async () => {
                      await deleteModule(m.id);
                      toast.success("Module deleted.");
                      refresh();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => newTopic(m.id)}>
                    <Plus className="mr-1 h-3.5 w-3.5" /> Topic
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => newKP(m.id)}>
                    <Plus className="mr-1 h-3.5 w-3.5" /> Fact
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{m.description}</p>

                <div className="space-y-2 pl-4">
                  {m.topics.map((t) => (
                    <div key={t.id} className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Input defaultValue={t.name} className="max-w-[240px]" />
                        <Input defaultValue={t.code} className="w-24" />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await saveTopic({
                              id: t.id,
                              moduleId: m.id,
                              code: t.code,
                              name: t.name,
                              order: t.order,
                            });
                            toast.success("Topic saved.");
                            refresh();
                          }}
                        >
                          <Save className="mr-1 h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-500"
                          onClick={async () => {
                            await deleteTopic(t.id);
                            toast.success("Topic deleted.");
                            refresh();
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => newKP(m.id, t.id)}>
                          <Plus className="mr-1 h-3.5 w-3.5" /> Fact
                        </Button>
                      </div>

                      <div className="mt-2 space-y-1.5 pl-4">
                        {t.kps.map((kp) => (
                          <div key={kp.id} className="flex flex-wrap items-center gap-2 text-sm">
                            <FileText className="h-3.5 w-3.5 text-primary" />
                            <span className="min-w-[200px] max-w-[320px] truncate">{kp.title}</span>
                            <span className="text-xs text-muted-foreground">{kp.status}</span>
                            <Button size="sm" variant="ghost" onClick={() => newQuestion(kp.id)}>
                              <Plus className="mr-1 h-3.5 w-3.5" /> Q
                            </Button>
                            <select
                              value={kp.status}
                              onChange={async (e) => {
                                await setKnowledgePointStatus(kp.id, e.target.value);
                                toast.success("Status updated.");
                                refresh();
                              }}
                              className="rounded border border-white/10 bg-white/5 px-2 py-1 text-xs"
                            >
                              {["DRAFT", "PENDING_REVIEW", "APPROVED", "REJECTED", "ARCHIVED"].map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-500"
                              onClick={async () => {
                                await deleteKnowledgePoint(kp.id);
                                toast.success("Deleted.");
                                refresh();
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                            <div className="w-full pl-6 text-xs text-muted-foreground">
                              {kp.questions.map((q) => (
                                <div key={q.id} className="flex items-center gap-2 py-0.5">
                                  <span className="line-clamp-1 max-w-[420px]">{q.text}</span>
                                  <span className="text-[10px]">{q.verificationStatus}</span>
                                  <select
                                    value={q.verificationStatus}
                                    onChange={async (e) => {
                                      await setQuestionStatus(q.id, e.target.value);
                                      toast.success("Question status updated.");
                                      refresh();
                                    }}
                                    className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px]"
                                  >
                                    {["PENDING", "VERIFIED", "FLAGGED", "REJECTED"].map((s) => (
                                      <option key={s}>{s}</option>
                                    ))}
                                  </select>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-5 text-red-500"
                                    onClick={async () => {
                                      await deleteQuestion(q.id);
                                      toast.success("Question deleted.");
                                      refresh();
                                    }}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                        {t.kps.length === 0 && (
                          <p className="pl-4 text-xs text-muted-foreground">No knowledge points.</p>
                        )}
                      </div>
                    </div>
                  ))}
                  {m.topics.length === 0 && (
                    <p className="pl-4 text-xs text-muted-foreground">No topics yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeTab === "questions" && (
        <QuestionReview modules={modules} onChanged={refresh} />
      )}

      {activeTab === "ca" && (
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold">Current affairs</p>
              <span className="text-xs text-muted-foreground">{caCount} active items</span>
            </div>
            <CaForm onSaved={async () => { setCaCount((c) => c + 1); refresh(); }} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function QuestionReview({ modules, onChanged }: { modules: AdminModule[]; onChanged: () => void }) {
  const allQuestions = modules.flatMap((m) => m.topics.flatMap((t) => t.kps.flatMap((kp) =>
    kp.questions.map((q) => ({ ...q, kpTitle: kp.title }))
  )));
  const flagged = allQuestions.filter((q) => q.verificationStatus === "FLAGGED");

  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="p-4">
          <p className="text-sm font-semibold">
            Flagged for review: <span className="text-red-500">{flagged.length}</span>
          </p>
        </CardContent>
      </Card>
      <div className="space-y-2">
        {flagged.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">No flagged questions.</p>
        )}
        {flagged.map((q) => (
          <Card key={q.id}>
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm">{q.text}</p>
                <p className="text-xs text-muted-foreground">{q.kpTitle}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await setQuestionStatus(q.id, "VERIFIED");
                  toast.success("Approved.");
                  onChanged();
                }}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-500"
                onClick={async () => {
                  await setQuestionStatus(q.id, "REJECTED");
                  toast.success("Rejected.");
                  onChanged();
                }}
              >
                Reject
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function CaForm({ onSaved }: { onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("NATIONAL");
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [source, setSource] = useState("");
  const [priority, setPriority] = useState(5);

  const submit = async () => {
    if (!title || !summary || !source) {
      toast.error("Title, summary and source are required.");
      return;
    }
    const res = await saveCurrentAffair({
      title,
      summary,
      category,
      eventDate: new Date(eventDate),
      source,
      cpriPriority: priority,
      isMonthly: true,
      isQuarterly: true,
    });
    if (res.ok) {
      toast.success("Current affair added.");
      setTitle("");
      setSummary("");
      setSource("");
      onSaved();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-3">
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title / event" />
      <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What happened" rows={3} />
      <div className="grid gap-2 sm:grid-cols-4">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
        >
          {["NATIONAL", "INTERNATIONAL", "GOVT_SCHEMES", "ECONOMY", "BANKING", "SCIENCE_TECH", "DEFENCE", "ENVIRONMENT", "ENERGY_POWER", "APPOINTMENTS", "AWARDS", "SPORTS", "IMPORTANT_DAYS", "SUMMITS", "REPORTS", "INDICES", "BOOKS", "OBITUARIES", "ORGANIZATIONS", "SPACE", "INFRASTRUCTURE"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        <Input type="number" min={1} max={10} value={priority} onChange={(e) => setPriority(parseInt(e.target.value) || 5)} placeholder="Priority 1-10" />
        <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Source" />
      </div>
      <Button onClick={submit}>Add current affair</Button>
    </div>
  );
}