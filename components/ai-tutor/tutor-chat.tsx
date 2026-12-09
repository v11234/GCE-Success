"use client";

import * as React from "react";
import { toast } from "react-toastify";
import {
  Bot,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  PanelLeft,
  Plus,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { MarkdownMath } from "@/components/shared/markdown-math";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface ConversationItem {
  id: string;
  title: string;
  subjectId: string | null;
  subjectName: string | null;
  messages: { id: string; role: string; contentMd: string }[];
}

interface TutorChatProps {
  initialConversations: ConversationItem[];
  subjects: { id: string; name: string; levelShort: string }[];
  geminiConfigured: boolean;
}

const SUGGESTED_PROMPTS = [
  "Explain the First Law of Thermodynamics with a worked GCE example.",
  "How do I solve quadratic equations by completing the square?",
  "Compare mitosis and meiosis for GCE Biology.",
  "Walk me through Newton's Second Law step by step.",
];

export function TutorChat({
  initialConversations,
  subjects,
  geminiConfigured,
}: TutorChatProps) {
  const [conversations, setConversations] = React.useState(initialConversations);
  const [activeId, setActiveId] = React.useState<string | null>(
    initialConversations[0]?.id ?? null,
  );
  const [subjectId, setSubjectId] = React.useState("");
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [showMobileHistory, setShowMobileHistory] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const msgSeqRef = React.useRef(0);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages.length, loading]);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("Copied response to clipboard.");
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error("Could not copy text.");
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setInput("");

    msgSeqRef.current += 1;
    const tempUserMsg = {
      id: `temp-${msgSeqRef.current}`,
      role: "USER",
      contentMd: trimmed,
    };

    if (activeConv) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, messages: [...c.messages, tempUserMsg] }
            : c,
        ),
      );
    }

    try {
      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConv?.id,
          subjectId: subjectId || activeConv?.subjectId || undefined,
          message: trimmed,
        }),
      });

      const data = (await res.json()) as {
        conversationId?: string;
        title?: string;
        reply?: string;
        error?: string;
      };

      if (!res.ok || !data.reply || !data.conversationId) {
        toast.error(data.error ?? "Failed to get a response from AI Tutor.");
        return;
      }

      msgSeqRef.current += 1;
      const assistantMsg = {
        id: `ai-${msgSeqRef.current}`,
        role: "ASSISTANT",
        contentMd: data.reply,
      };

      if (activeConv) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, messages: [...c.messages, assistantMsg] }
              : c,
          ),
        );
      } else {
        const chosenSubject = subjects.find((s) => s.id === subjectId);
        const newConv: ConversationItem = {
          id: data.conversationId,
          title: data.title ?? trimmed.slice(0, 60),
          subjectId: subjectId || null,
          subjectName: chosenSubject?.name ?? null,
          messages: [tempUserMsg, assistantMsg],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(newConv.id);
      }
    } catch {
      toast.error("Network error while contacting AI Tutor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
      {/* Conversation History Sidebar */}
      <Card
        className={cn(
          "flex flex-col p-3 lg:h-[calc(100vh-14.5rem)]",
          showMobileHistory ? "block" : "hidden lg:flex",
        )}
      >
        <Button
          variant="default"
          size="sm"
          className="mb-3 w-full"
          onClick={() => {
            setActiveId(null);
            setShowMobileHistory(false);
          }}
        >
          <Plus className="h-4 w-4" />
          New Study Chat
        </Button>

        <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Saved Conversations
        </p>

        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {conversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              No saved chats yet. Ask a question to begin.
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveId(c.id);
                  setShowMobileHistory(false);
                }}
                className={cn(
                  "flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                  c.id === activeId
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{c.title}</span>
                  {c.subjectName && (
                    <span className="mt-0.5 block truncate text-[10px] opacity-75">
                      {c.subjectName}
                    </span>
                  )}
                </span>
              </button>
            ))
          )}
        </div>
      </Card>

      {/* Main Chat Workspace */}
      <Card className="flex h-[72vh] flex-col overflow-hidden lg:h-[calc(100vh-14.5rem)]">
        {/* Chat Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 lg:hidden shrink-0"
              aria-label="Toggle conversations"
              onClick={() => setShowMobileHistory((v) => !v)}
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Bot className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {activeConv?.title ?? "New GCE Study Chat"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {activeConv?.subjectName ?? "Select a subject for targeted tutoring"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!activeConv && (
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="h-8 max-w-[200px] rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
              >
                <option value="">General GCE Studies</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.levelShort} — {s.name}
                  </option>
                ))}
              </select>
            )}
            <Badge variant={geminiConfigured ? "success" : "warning"}>
              {geminiConfigured ? "Gemini Live" : "Key Needed"}
            </Badge>
          </div>
        </div>

        {/* Scrollable Message Feed */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-8 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground">
                What would you like to master today?
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Ask about any Cameroon GCE O Level or A Level topic, formula, or
                past question for step-by-step explanations with formatted math.
              </p>
              <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!geminiConfigured || loading}
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-border bg-muted/40 p-3.5 text-left text-xs font-medium text-foreground transition-all hover:border-primary/50 hover:bg-muted cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              {activeConv.messages.map((m) => {
                const isAssistant = m.role === "ASSISTANT";
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "flex items-start gap-3",
                      isAssistant ? "justify-start" : "justify-end",
                    )}
                  >
                    {isAssistant && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={cn(
                        "min-w-0 rounded-2xl",
                        isAssistant
                          ? "flex-1 border border-border bg-card px-5 py-4 shadow-xs"
                          : "max-w-[80%] bg-primary px-4 py-3 text-sm text-white shadow-xs",
                      )}
                    >
                      {isAssistant ? (
                        <>
                          <div className="mb-2 flex items-center justify-between border-b border-border/60 pb-2">
                            <span className="text-xs font-semibold text-primary">
                              GCE Success AI Tutor
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopy(m.id, m.contentMd)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            >
                              {copiedId === m.id ? (
                                <>
                                  <Check className="h-3 w-3 text-success" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                          <MarkdownMath content={m.contentMd} />
                        </>
                      ) : (
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {m.contentMd}
                        </p>
                      )}
                    </div>

                    {!isAssistant && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-secondary">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    Preparing step-by-step explanation...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input Composer */}
        <div className="border-t border-border bg-card p-3 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="mx-auto flex max-w-3xl items-center gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                geminiConfigured
                  ? "Ask a question about any GCE topic, formula, or mistake..."
                  : "Add GEMINI_API_KEY in .env to chat with the AI Tutor..."
              }
              disabled={!geminiConfigured || loading}
              className="h-11"
            />
            <Button
              type="submit"
              size="lg"
              className="h-11 px-4"
              disabled={!geminiConfigured || loading || !input.trim()}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            AI responses are study aids and not official Cameroon GCE Board marking
            decisions.
          </p>
        </div>
      </Card>
    </div>
  );
}
