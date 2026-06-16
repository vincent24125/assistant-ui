"use client";

import { AssistantRuntimeProvider, useAuiState } from "@assistant-ui/react";
import {
  useChatRuntime,
  AssistantChatTransport,
} from "@assistant-ui/react-ai-sdk";
import { lastAssistantMessageIsCompleteWithToolCalls } from "ai";
import {
  Activity,
  Bot,
  BrainCircuit,
  CheckCircle2,
  CircleDot,
  Code2,
  Database,
  FileSearch,
  Gauge,
  MessageSquareText,
  PanelRight,
  Play,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { Thread } from "@/components/assistant-ui/thread";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { ThreadListSidebar } from "@/components/assistant-ui/threadlist-sidebar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

const agentTools = [
  {
    icon: FileSearch,
    name: "Knowledge search",
    detail: "Docs, tickets, policies",
    status: "Ready",
  },
  {
    icon: Terminal,
    name: "Shell runner",
    detail: "Local repo commands",
    status: "Scoped",
  },
  {
    icon: Code2,
    name: "Code editor",
    detail: "Patch and review files",
    status: "Ready",
  },
  {
    icon: Database,
    name: "Memory store",
    detail: "Project preferences",
    status: "Synced",
  },
];

const taskQueue = [
  {
    title: "Inspect repository context",
    idleState: "Ready",
    runningState: "Done",
    completeState: "Done",
    idleProgress: 0,
    runningProgress: 100,
    completeProgress: 100,
  },
  {
    title: "Run local component search",
    idleState: "Ready",
    runningState: "Running",
    completeState: "Done",
    idleProgress: 0,
    runningProgress: 68,
    completeProgress: 100,
  },
  {
    title: "Compose status cards",
    idleState: "Ready",
    runningState: "Queued",
    completeState: "Done",
    idleProgress: 0,
    runningProgress: 32,
    completeProgress: 100,
  },
  {
    title: "Stream final answer",
    idleState: "Ready",
    runningState: "Queued",
    completeState: "Done",
    idleProgress: 0,
    runningProgress: 12,
    completeProgress: 100,
  },
];

export const Assistant = () => {
  const runtime = useChatRuntime({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    transport: new AssistantChatTransport({
      api: "/api/chat",
    }),
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <SidebarProvider>
        <div className="bg-background flex h-dvh w-full pr-0.5">
          <ThreadListSidebar />
          <SidebarInset>
            <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b px-4">
              <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger />
                <Separator orientation="vertical" className="mr-2 h-4" />
                <div className="flex min-w-0 flex-col">
                  <Breadcrumb>
                    <BreadcrumbList>
                      <BreadcrumbItem>
                        <BreadcrumbPage>Research Agent</BreadcrumbPage>
                      </BreadcrumbItem>
                    </BreadcrumbList>
                  </Breadcrumb>
                  <span className="text-muted-foreground hidden truncate text-xs sm:block">
                    Plan, search, code, and summarize from one local workspace.
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge
                  variant="outline"
                  className="hidden gap-1.5 rounded-md px-2.5 py-1 md:inline-flex"
                >
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Online
                </Badge>
                <Button variant="outline" size="sm" className="hidden sm:flex">
                  <Settings2 />
                  Configure
                </Button>
                <Button size="sm">
                  <Play />
                  Run
                </Button>
              </div>
            </header>
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden xl:grid-cols-[minmax(0,1fr)_360px]">
              <main className="bg-muted/20 min-h-0 border-r">
                <div className="mx-auto flex h-full max-w-5xl flex-col">
                  <div className="bg-background/80 grid gap-3 border-b p-4 backdrop-blur md:grid-cols-3">
                    <AgentSummaryCard
                      icon={BrainCircuit}
                      label="Agent profile"
                      value="Product Researcher"
                      detail="Structured analysis and action planning"
                    />
                    <AgentSummaryCard
                      icon={ShieldCheck}
                      label="Guardrails"
                      value="Review required"
                      detail="Confirms before external changes"
                    />
                    <AgentSummaryCard
                      icon={Zap}
                      label="Execution"
                      value="Tool enabled"
                      detail="Search, shell, patches, and reports"
                    />
                  </div>
                  <div className="min-h-0 flex-1 overflow-hidden">
                    <Thread />
                  </div>
                </div>
              </main>
              <AgentControlPanel />
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </AssistantRuntimeProvider>
  );
};

function AgentSummaryCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <section className="bg-card rounded-lg border p-3 shadow-xs">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-md">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs font-medium">{label}</p>
          <p className="truncate text-sm font-semibold">{value}</p>
          <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
            {detail}
          </p>
        </div>
      </div>
    </section>
  );
}

function AgentControlPanel() {
  const isRunning = useAuiState((s) => s.thread.isRunning);
  const hasMessages = useAuiState((s) => s.thread.messages.length > 0);
  const runState = isRunning ? "running" : hasMessages ? "complete" : "idle";
  const runStats = [
    ["Mode", "Mock"],
    ["API", "Local only"],
    ["Tools", isRunning ? "2 running" : hasMessages ? "2 complete" : "2 ready"],
    ["State", isRunning ? "Streaming" : hasMessages ? "Complete" : "Ready"],
  ];

  return (
    <aside className="bg-background hidden min-h-0 flex-col xl:flex">
      <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <PanelRight className="text-muted-foreground size-4" />
          <h2 className="text-sm font-semibold">Agent Console</h2>
        </div>
        <Badge
          variant={isRunning ? "default" : "secondary"}
          className="rounded-md"
        >
          {isRunning ? "Running" : "Mock"}
        </Badge>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <Tabs defaultValue="run" className="gap-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="run">Run</TabsTrigger>
            <TabsTrigger value="tools">Tools</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="run" className="space-y-4">
            <section className="bg-card rounded-lg border p-4">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Current objective</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Preview an AI agent page with local-only streamed states.
                  </p>
                </div>
                <Sparkles
                  className={
                    isRunning
                      ? "text-primary size-4 shrink-0 animate-pulse"
                      : "text-primary size-4 shrink-0"
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {runStats.map(([label, value]) => (
                  <div key={label} className="rounded-md border p-3">
                    <p className="text-muted-foreground text-xs">{label}</p>
                    <p className="mt-1 text-sm font-semibold">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-card rounded-lg border p-4">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-semibold">Task queue</p>
                <Badge variant="outline" className="rounded-md">
                  4 steps
                </Badge>
              </div>
              <div className="space-y-4">
                {taskQueue.map((task) => (
                  <TaskQueueItem
                    key={task.title}
                    task={task}
                    state={runState}
                  />
                ))}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="tools" className="space-y-4">
            <section className="bg-card rounded-lg border p-4">
              <div className="mb-4 flex items-center gap-2">
                <Bot className="text-primary size-4" />
                <p className="text-sm font-semibold">Enabled capabilities</p>
              </div>
              <div className="space-y-2">
                {agentTools.map((tool) => (
                  <div
                    key={tool.name}
                    className="flex items-center justify-between gap-3 rounded-md border p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-md">
                        <tool.icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {tool.name}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {tool.detail}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="rounded-md">
                      {tool.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4">
            <section className="bg-card rounded-lg border p-4">
              <div className="mb-4 flex items-center gap-2">
                <Activity className="text-primary size-4" />
                <p className="text-sm font-semibold">Activity stream</p>
              </div>
              <div className="space-y-3">
                <LogRow icon={Search} text="Indexed local starter template" />
                <LogRow
                  icon={MessageSquareText}
                  text={
                    isRunning
                      ? "Streaming local mock response"
                      : "Chat runtime attached to local /api/chat"
                  }
                />
                <LogRow icon={Gauge} text="Workspace layout composed" />
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </aside>
  );
}

function TaskQueueItem({
  task,
  state,
}: {
  task: (typeof taskQueue)[number];
  state: "idle" | "running" | "complete";
}) {
  const itemState =
    state === "idle"
      ? task.idleState
      : state === "running"
        ? task.runningState
        : task.completeState;
  const progress =
    state === "idle"
      ? task.idleProgress
      : state === "running"
        ? task.runningProgress
        : task.completeProgress;
  const done = itemState === "Done";
  const active = itemState === "Running";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {done ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          ) : (
            <CircleDot
              className={
                active
                  ? "text-primary size-4 shrink-0 animate-pulse"
                  : "text-muted-foreground size-4 shrink-0"
              }
            />
          )}
          <span className="truncate text-sm">{task.title}</span>
        </div>
        <span className="text-muted-foreground shrink-0 text-xs">
          {itemState}
        </span>
      </div>
      <Progress value={progress} className="h-1.5" />
    </div>
  );
}

function LogRow({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-md">
        <Icon className="size-4" />
      </div>
      <span className="text-muted-foreground">{text}</span>
    </div>
  );
}
