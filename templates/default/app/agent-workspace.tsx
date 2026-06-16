"use client";

import {
  type ComponentType,
  type ElementType,
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AssistantRuntimeProvider,
  type ToolCallMessagePartProps,
  useAssistantToolUI,
} from "@assistant-ui/react";
import {
  AssistantChatTransport,
  useChatRuntime,
} from "@assistant-ui/react-ai-sdk";
import {
  Archive,
  ArrowLeft,
  ArrowUp,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FileSearch,
  File,
  FileAudio,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  GitBranch,
  Grid3X3,
  History,
  Lightbulb,
  Image,
  List,
  Loader2,
  PanelRightClose,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  WorkflowIcon,
  X,
} from "lucide-react";
import { Badge as AssistantBadge } from "@/components/assistant-ui/badge";
import { File as AssistantFile } from "@/components/assistant-ui/file";
import { Thread } from "@/components/assistant-ui/thread";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  type Asset,
  type AssetCategory,
  type HistoryItem,
  type SectionId,
  type Workflow,
  type WorkflowStep,
  type WorkspaceDocument,
  assetCategories,
  assets,
  documents,
  historyItems,
  recentTasks,
  sections,
  skills,
  workflows,
} from "./workspace-data";
import { cn } from "@/lib/utils";

type PreviewTarget =
  | { kind: "document"; item: WorkspaceDocument }
  | { kind: "asset"; item: Asset }
  | null;

type SkillOption = {
  id: string;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
};

const navIcons: Record<SectionId, ElementType> = {
  agent: Bot,
  workflow: WorkflowIcon,
  assets: Folder,
  history: History,
};

const agentPlanItems = [
  { title: "脚本变体 - 1.0", status: "done" },
  { title: "脚本变体 - 1.1", status: "running" },
  { title: "脚本变体 - 1.2", status: "running" },
  { title: "脚本变体 - 1.3", status: "queued" },
  { title: "脚本变体 - 1.4", status: "queued" },
] as const;

const skillDescriptions: Record<string, string> = {
  "Audience Research": "Find audience language and objections",
  "Hook Generation": "Draft short-form opening angles",
  "Script Writing": "Create structured UGC scripts",
  "Video Prompting": "Turn scripts into shot prompts",
  "Asset Review": "Check local creative assets",
  "Report Generation": "Summarize findings into docs",
};

const skillIcons: Record<string, ComponentType<{ className?: string }>> = {
  "Audience Research": Search,
  "Hook Generation": Lightbulb,
  "Script Writing": FileText,
  "Video Prompting": FileVideo,
  "Asset Review": FileSearch,
  "Report Generation": FileSpreadsheet,
};

const skillOptions: SkillOption[] = skills.map((skill) => ({
  id: skill.toLowerCase().replaceAll(" ", "-"),
  label: skill,
  description: skillDescriptions[skill] ?? "Use this local skill",
  icon: skillIcons[skill] ?? Sparkles,
}));

const threadSkillOptions = skillOptions.map((skill) => ({
  id: skill.id,
  label: skill.label,
  description: skill.description,
  icon: skill.label,
}));

export function AgentWorkspace() {
  const [activeSection, setActiveSection] = useState<SectionId>("agent");
  const [preview, setPreview] = useState<PreviewTarget>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState(
    historyItems[0].id,
  );

  const changeSection = (section: SectionId) => {
    setActiveSection(section);
    setPreview(null);
  };

  const openHistoryTask = (task: string) => {
    const matchedHistory = historyItems.find((item) => item.title === task);
    setSelectedHistoryId(matchedHistory?.id ?? historyItems[0].id);
    changeSection("history");
  };

  const openDocument = (document: WorkspaceDocument) =>
    setPreview({ kind: "document", item: document });
  const openAsset = (asset: Asset) =>
    setPreview({ kind: "asset", item: asset });

  return (
    <div className="bg-background text-foreground flex h-dvh overflow-hidden">
      <WorkspaceSidebar
        activeSection={activeSection}
        onSectionChange={changeSection}
        onOpenHistoryTask={openHistoryTask}
      />
      <main className="min-w-0 flex-1 overflow-hidden">
        {activeSection === "agent" && (
          <AgentPage onOpenDocument={openDocument} />
        )}
        {activeSection === "workflow" && <WorkflowPage />}
        {activeSection === "assets" && <AssetsPage onOpenAsset={openAsset} />}
        {activeSection === "history" && (
          <HistoryPage
            selectedHistoryId={selectedHistoryId}
            onOpenDocument={openDocument}
          />
        )}
      </main>
      {preview ? (
        <PreviewPanel preview={preview} onClose={() => setPreview(null)} />
      ) : activeSection === "workflow" || activeSection === "assets" ? (
        <CopilotPanel />
      ) : null}
    </div>
  );
}

function WorkspaceSidebar({
  activeSection,
  onSectionChange,
  onOpenHistoryTask,
}: {
  activeSection: SectionId;
  onSectionChange: (section: SectionId) => void;
  onOpenHistoryTask: (task: string) => void;
}) {
  return (
    <aside className="bg-sidebar text-sidebar-foreground flex w-72 shrink-0 flex-col border-r">
      <div className="flex h-16 items-center gap-3 border-b px-4">
        <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Agent Workbench</p>
          <p className="text-muted-foreground truncate text-xs">
            Local prototype
          </p>
        </div>
      </div>
      <div className="p-3">
        <Button className="w-full justify-start" size="sm">
          <Plus />
          New task
        </Button>
      </div>
      <nav className="space-y-1 px-3">
        {sections.map((section) => {
          const Icon = navIcons[section.id];
          const active = section.id === activeSection;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onSectionChange(section.id)}
              className={`flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              {section.label}
            </button>
          );
        })}
      </nav>
      <Separator className="my-4" />
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <p className="text-muted-foreground mb-2 px-3 text-xs font-medium">
          History
        </p>
        <div className="space-y-1">
          {recentTasks.map((task) => (
            <button
              key={task}
              type="button"
              className="hover:bg-sidebar-accent/60 text-muted-foreground hover:text-foreground block w-full truncate rounded-md px-3 py-2 text-left text-xs"
              onClick={() => onOpenHistoryTask(task)}
            >
              {task}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

function AgentPage({
  onOpenDocument,
}: {
  onOpenDocument: (document: WorkspaceDocument) => void;
}) {
  const runtime = useChatRuntime({
    transport: new AssistantChatTransport({
      api: "/api/chat",
    }),
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <AgentDocumentTool onOpenDocument={onOpenDocument} />
      <Thread slashSkills={threadSkillOptions} slashIconMap={skillIcons} />
    </AssistantRuntimeProvider>
  );
}

function AgentDocumentTool({
  onOpenDocument,
}: {
  onOpenDocument: (document: WorkspaceDocument) => void;
}) {
  const render = useMemo(
    () =>
      function DocumentArtifactTool({
        args,
        result,
        status,
      }: ToolCallMessagePartProps<
        { documentId?: string },
        { documentId?: string }
      >) {
        const documentId = result?.documentId ?? args.documentId;
        const document =
          documents.find((item) => item.id === documentId) ?? documents[0];

        if (status.type === "running") {
          return (
            <div className="mt-3 flex items-center gap-2 px-2 text-sm">
              <span
                data-slot="aui_assistant-message-indicator"
                className="animate-pulse font-sans"
                aria-label="Assistant is working"
              >
                {"●"}
              </span>
              <span className="text-muted-foreground">
                正在生成 Markdown 文档
              </span>
            </div>
          );
        }

        return (
          <div className="mt-3 flex flex-col items-start gap-2 px-2">
            <DocumentCard
              document={document}
              onOpen={() => onOpenDocument(document)}
            />
          </div>
        );
      },
    [onOpenDocument],
  );

  useAssistantToolUI({
    toolName: "create_document_artifact",
    render,
    display: "standalone",
  });

  return null;
}

function StaticChatBubble({
  message,
  onOpenDocument,
}: {
  message: HistoryItem["messages"][number] & { id?: string };
  onOpenDocument: (document: WorkspaceDocument) => void;
}) {
  const isUser = message.role === "user";
  if (isUser) {
    return (
      <div
        data-slot="aui_user-message-root"
        data-role="user"
        className="fade-in slide-in-from-bottom-1 animate-in grid auto-rows-auto grid-cols-[minmax(72px,1fr)_auto] content-start gap-y-2 px-2 duration-150 [&:where(>*)]:col-start-2"
      >
        <div className="aui-user-message-content-wrapper relative col-start-2 min-w-0">
          <div className="aui-user-message-content peer bg-muted text-foreground rounded-xl px-4 py-2 wrap-break-word empty:hidden">
            <p className="text-sm leading-6">{message.content}</p>
          </div>
        </div>
      </div>
    );
  }

  const messageDocuments = message.documents
    ?.map((id) => documents.find((document) => document.id === id))
    .filter(Boolean) as WorkspaceDocument[] | undefined;

  return (
    <div
      data-slot="aui_assistant-message-root"
      data-role="assistant"
      className="fade-in slide-in-from-bottom-1 animate-in relative duration-150"
    >
      <div
        data-slot="aui_assistant-message-content"
        className="text-foreground px-2 leading-relaxed wrap-break-word"
      >
        <p className="text-sm leading-6">{message.content}</p>
        {messageDocuments && messageDocuments.length > 0 && (
          <div className="mt-3 flex flex-col items-start gap-2">
            {messageDocuments.map((document) => (
              <DocumentCard
                key={document.id}
                document={document}
                onOpen={() => onOpenDocument(document)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LoadingLine({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        data-slot="aui_assistant-message-indicator"
        className="animate-pulse font-sans"
        aria-label="Assistant is working"
      >
        {"●"}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}

function SkillComposer({
  className,
  input,
  selectedSkill,
  placeholder,
  submitLabel,
  compact = false,
  onInputChange,
  onSkillChange,
  onSubmit,
}: {
  className?: string;
  input: string;
  selectedSkill?: SkillOption;
  placeholder: string;
  submitLabel?: string;
  compact?: boolean;
  onInputChange: (value: string) => void;
  onSkillChange: (skill: SkillOption | undefined) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const slashQuery = input.startsWith("/") ? input.slice(1).toLowerCase() : "";
  const showSkills = input.startsWith("/");
  const filteredSkills = skillOptions.filter(
    (skill) =>
      skill.label.toLowerCase().includes(slashQuery) ||
      skill.description.toLowerCase().includes(slashQuery),
  );

  return (
    <form
      onSubmit={onSubmit}
      className={cn("relative flex min-w-0 flex-col gap-2", className)}
    >
      {showSkills && (
        <Command className="absolute bottom-[calc(100%+0.5rem)] left-0 z-20 w-full overflow-hidden rounded-lg border shadow-lg">
          <CommandList className="max-h-72">
            <CommandEmpty>No matching skills</CommandEmpty>
            <CommandGroup heading="Skills">
              {filteredSkills.map((skill) => {
                const Icon = skill.icon;
                return (
                  <CommandItem
                    key={skill.id}
                    value={`${skill.label} ${skill.description}`}
                    onSelect={() => {
                      onSkillChange(skill);
                      onInputChange("");
                    }}
                    className="items-start gap-3 px-3 py-2.5"
                  >
                    <div className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-md border">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        /{skill.label}
                      </p>
                      <p className="text-muted-foreground truncate text-xs">
                        {skill.description}
                      </p>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      )}
      <div
        className={cn(
          "bg-background border-border/60 focus-within:border-border flex min-w-0 flex-col gap-2 rounded-3xl border p-2 shadow-[0_4px_16px_-8px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] transition-[border-color,box-shadow] focus-within:shadow-[0_6px_24px_-8px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.05)]",
          compact && "rounded-xl",
        )}
      >
        {selectedSkill && (
          <div className="flex px-1 pt-1">
            <SkillChip
              skill={selectedSkill}
              onRemove={() => onSkillChange(undefined)}
            />
          </div>
        )}
        <div className="min-w-0">
          <Textarea
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder={placeholder}
            rows={1}
            className={cn(
              "aui-composer-input placeholder:text-muted-foreground/80 max-h-32 min-h-10 w-full resize-none border-0 bg-transparent px-2.5 py-1 text-base shadow-none outline-none focus-visible:ring-0",
              compact && "h-9 text-sm",
            )}
          />
        </div>
        <div className="relative flex items-center justify-between">
          <TooltipIconButton
            tooltip="Add attachment"
            type="button"
            variant="ghost"
            size={compact ? "icon-xs" : "icon-sm"}
            className="aui-composer-add-attachment rounded-full"
          >
            <Plus />
          </TooltipIconButton>
          <TooltipIconButton
            tooltip={submitLabel ?? "Send"}
            type="submit"
            size={compact ? "icon-sm" : "default"}
            className={cn(
              "aui-composer-send rounded-full",
              compact ? undefined : "size-7 p-1",
            )}
          >
            {compact ? <Send /> : <ArrowUp className="size-4.5" />}
          </TooltipIconButton>
        </div>
      </div>
    </form>
  );
}

function SkillChip({
  skill,
  onRemove,
}: {
  skill: SkillOption;
  onRemove?: () => void;
}) {
  const Icon = skill.icon;
  return (
    <AssistantBadge
      variant="info"
      size="lg"
      className="gap-1.5 rounded-md py-1 text-sm"
    >
      <Icon className="size-3.5" />
      {skill.label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="-me-1 flex size-4 items-center justify-center rounded-sm hover:bg-blue-200/70"
          aria-label="Remove skill"
        >
          <X className="size-3" />
        </button>
      )}
    </AssistantBadge>
  );
}

function PlanCard({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="rounded-lg py-4">
      <CardHeader className="gap-2 px-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className={compact ? "text-sm" : "text-base"}>
              脚本变体
            </CardTitle>
            <CardDescription>
              本地模拟任务进度，不连接外部服务。
            </CardDescription>
          </div>
          <Badge variant="secondary" className="rounded-md">
            Running
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 px-4">
        <Progress value={44} />
        <div className="space-y-2">
          {agentPlanItems.map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <TaskStatusIcon status={item.status} />
                <span className="truncate text-sm">{item.title}</span>
              </div>
              <span className="text-muted-foreground text-xs">
                {item.status === "done"
                  ? "Complete"
                  : item.status === "running"
                    ? "Writing"
                    : "Queued"}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function TaskStatusIcon({
  status,
}: {
  status: (typeof agentPlanItems)[number]["status"];
}) {
  if (status === "done") {
    return <CheckCircle2 className="text-primary size-4 shrink-0" />;
  }
  if (status === "running") {
    return <Loader2 className="text-primary size-4 shrink-0 animate-spin" />;
  }
  return <Clock className="text-muted-foreground size-4 shrink-0" />;
}

function ApprovalCard({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="rounded-lg py-4">
      <CardHeader className="gap-2 px-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className={compact ? "text-sm" : "text-base"}>
              请审批脚本变体 - 1.0
            </CardTitle>
            <CardDescription>
              审批通过后才会继续生成完整的变体包。
            </CardDescription>
          </div>
          <Badge variant="outline" className="rounded-md">
            Review
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 px-4">
        <div className="flex items-center justify-between gap-3 rounded-md border p-3">
          <div className="flex min-w-0 items-center gap-2">
            <FileCheck2 className="text-muted-foreground size-4 shrink-0" />
            <span className="truncate text-sm font-medium">脚本变体 - 1.0</span>
          </div>
          <Button size="sm" variant="outline">
            Open
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline">
            <Check />
            通过
          </Button>
          <Button variant="outline">不通过</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DocumentCard({
  document,
  onOpen,
}: {
  document: WorkspaceDocument;
  onOpen: () => void;
}) {
  return (
    <button type="button" onClick={onOpen} className="max-w-full text-left">
      <AssistantFile.Root variant="outline" className="max-w-full">
        <AssistantFile.Icon mimeType="text/markdown" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <AssistantFile.Name>{document.title}</AssistantFile.Name>
          <span className="text-muted-foreground line-clamp-1 text-xs">
            {document.summary}
          </span>
        </div>
        <AssistantFile.Size bytes={document.content.length} />
      </AssistantFile.Root>
    </button>
  );
}

function WorkflowPage() {
  const [query, setQuery] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(
    null,
  );
  const filtered = workflows.filter((workflow) =>
    workflow.name.toLowerCase().includes(query.toLowerCase()),
  );

  if (selectedWorkflow) {
    return (
      <WorkflowCanvas
        workflow={selectedWorkflow}
        onBack={() => setSelectedWorkflow(null)}
      />
    );
  }

  return (
    <section className="flex h-full flex-col">
      <WorkspaceHeader
        title="Workflow"
        description="Open a workflow into a local canvas-style board."
      >
        <div className="relative w-64">
          <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search workflows"
            className="pl-9"
          />
        </div>
        <Button onClick={() => setSelectedWorkflow(workflows[0])}>
          <Plus />
          New Canvas
        </Button>
      </WorkspaceHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((workflow) => (
            <WorkflowCard
              key={workflow.id}
              workflow={workflow}
              onOpen={() => setSelectedWorkflow(workflow)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkflowCard({
  workflow,
  onOpen,
}: {
  workflow: Workflow;
  onOpen: () => void;
}) {
  return (
    <Card className="rounded-lg">
      <CardHeader>
        <CardTitle>{workflow.name}</CardTitle>
        <CardDescription>{workflow.description}</CardDescription>
        <CardAction>
          <Badge
            variant={workflow.status === "Running" ? "default" : "outline"}
          >
            {workflow.status}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {workflow.steps.length} nodes
          </span>
          <span className="text-muted-foreground">{workflow.lastEdited}</span>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onOpen}>
            <Edit3 />
            Edit
          </Button>
          <Button size="sm" onClick={onOpen}>
            <Play />
            Run
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function WorkflowCanvas({
  workflow,
  onBack,
}: {
  workflow: Workflow;
  onBack: () => void;
}) {
  return (
    <section className="flex h-full flex-col">
      <WorkspaceHeader
        title={workflow.name}
        description="Canvas-style workflow view using local cards and states."
      >
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Back
        </Button>
        <Button>
          <Play />
          Run
        </Button>
      </WorkspaceHeader>
      <div className="bg-muted/30 min-h-0 flex-1 overflow-auto p-6">
        <div className="relative min-h-[680px] min-w-[880px] rounded-lg border bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] bg-[length:24px_24px] p-8">
          <CanvasNode
            className="absolute top-10 left-10"
            icon={GitBranch}
            eyebrow="Trigger"
            title="User request"
            description="Chat prompt starts this local workflow."
            status="Ready"
          />
          {workflow.steps.map((step, index) => (
            <WorkflowNode
              key={step.id}
              step={step}
              index={index}
              total={workflow.steps.length}
            />
          ))}
          <CanvasNode
            className="absolute top-[470px] left-[610px]"
            icon={FileCheck2}
            eyebrow="Approval"
            title="Review output"
            description="Approver checks generated document and run state."
            status="Review"
          />
        </div>
      </div>
    </section>
  );
}

function WorkflowNode({
  step,
  index,
  total,
}: {
  step: WorkflowStep;
  index: number;
  total: number;
}) {
  const positions = [
    "top-10 left-[330px]",
    "top-[190px] left-[520px]",
    "top-[350px] left-[260px]",
    "top-[500px] left-[60px]",
  ];

  return (
    <>
      <Connector index={index} total={total} />
      <CanvasNode
        className={`absolute ${positions[index] ?? "top-[520px] left-[430px]"}`}
        icon={Bot}
        eyebrow={step.owner}
        title={step.title}
        description="Local node state shown as a canvas interaction placeholder."
        status={step.status}
      />
    </>
  );
}

function Connector({ index, total }: { index: number; total: number }) {
  const connectors = [
    "top-[88px] left-[262px] w-[76px]",
    "top-[175px] left-[490px] h-[70px] w-[76px] rotate-45",
    "top-[340px] left-[435px] w-[110px] -rotate-12",
    "top-[500px] left-[245px] w-[390px] rotate-6",
  ];

  if (index >= Math.min(total, connectors.length)) return null;
  return (
    <div
      className={`border-primary/30 absolute border-t-2 ${connectors[index]}`}
    />
  );
}

function CanvasNode({
  className,
  icon: Icon,
  eyebrow,
  title,
  description,
  status,
}: {
  className: string;
  icon: ElementType;
  eyebrow: string;
  title: string;
  description: string;
  status: WorkflowStep["status"];
}) {
  return (
    <Card className={`w-64 rounded-lg py-4 shadow-sm ${className}`}>
      <CardContent className="space-y-3 px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-md border">
              <Icon className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-muted-foreground truncate text-xs">
                {eyebrow}
              </p>
              <p className="truncate text-sm font-semibold">{title}</p>
            </div>
          </div>
          <Badge variant={status === "Running" ? "default" : "outline"}>
            {status}
          </Badge>
        </div>
        <p className="text-muted-foreground line-clamp-2 text-xs">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

function AssetsPage({ onOpenAsset }: { onOpenAsset: (asset: Asset) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<AssetCategory>("All");
  const [view, setView] = useState<"grid" | "list">("grid");
  const filteredAssets = useMemo(
    () =>
      assets.filter((asset) => {
        const matchesQuery = asset.name
          .toLowerCase()
          .includes(query.toLowerCase());
        const matchesCategory =
          category === "All" ||
          `${asset.type}s` === category ||
          (category === "Files" && asset.type === "File");
        return matchesQuery && matchesCategory;
      }),
    [category, query],
  );

  return (
    <section className="flex h-full flex-col">
      <WorkspaceHeader title="Assets" description="Browse local mock files.">
        <div className="relative w-64">
          <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search assets"
            className="pl-9"
          />
        </div>
        <Select
          value={category}
          onValueChange={(value) => setCategory(value as AssetCategory)}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {assetCategories.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex rounded-md border p-1">
          <Button
            size="icon-sm"
            variant={view === "grid" ? "secondary" : "ghost"}
            onClick={() => setView("grid")}
          >
            <Grid3X3 />
          </Button>
          <Button
            size="icon-sm"
            variant={view === "list" ? "secondary" : "ghost"}
            onClick={() => setView("list")}
          >
            <List />
          </Button>
        </div>
      </WorkspaceHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {view === "grid" ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredAssets.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                onOpen={() => onOpenAsset(asset)}
              />
            ))}
          </div>
        ) : (
          <AssetTable assets={filteredAssets} onOpenAsset={onOpenAsset} />
        )}
      </div>
    </section>
  );
}

function AssetCard({ asset, onOpen }: { asset: Asset; onOpen: () => void }) {
  const Icon = assetIcon(asset.type);
  return (
    <button type="button" onClick={onOpen} className="text-left">
      <Card className="hover:border-primary/50 gap-3 rounded-lg py-4 transition-colors">
        <CardContent className="space-y-3 px-4">
          <div className="bg-muted flex aspect-video items-center justify-center rounded-md border">
            <Icon className="text-muted-foreground size-10" />
          </div>
          <div>
            <p className="truncate text-sm font-medium">{asset.name}</p>
            <p className="text-muted-foreground mt-1 text-xs">
              {asset.type} · {asset.modified}
            </p>
          </div>
        </CardContent>
      </Card>
    </button>
  );
}

function AssetTable({
  assets,
  onOpenAsset,
}: {
  assets: Asset[];
  onOpenAsset: (asset: Asset) => void;
}) {
  return (
    <Card className="rounded-lg py-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Modified</TableHead>
            <TableHead>Type</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {assets.map((asset) => (
            <TableRow
              key={asset.id}
              className="cursor-pointer"
              onClick={() => onOpenAsset(asset)}
            >
              <TableCell>{asset.name}</TableCell>
              <TableCell className="text-muted-foreground">
                {asset.modified}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{asset.type}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function HistoryPage({
  selectedHistoryId,
  onOpenDocument,
}: {
  selectedHistoryId: string;
  onOpenDocument: (document: WorkspaceDocument) => void;
}) {
  const [selected, setSelected] = useState<HistoryItem>(
    historyItems.find((item) => item.id === selectedHistoryId) ??
      historyItems[0],
  );
  const [query, setQuery] = useState("");
  const [input, setInput] = useState("");
  const [selectedSkill, setSelectedSkill] = useState<SkillOption | undefined>();
  const filtered = historyItems.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    setSelected(
      historyItems.find((item) => item.id === selectedHistoryId) ??
        historyItems[0],
    );
  }, [selectedHistoryId]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim() && !selectedSkill) return;
    setInput("");
    setSelectedSkill(undefined);
  };

  return (
    <section className="flex h-full flex-col">
      <WorkspaceHeader
        title="History"
        description="Open a past chat and continue reading the conversation."
      >
        <div className="relative w-72">
          <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search history"
            className="pl-9"
          />
        </div>
      </WorkspaceHeader>
      <div className="grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)] overflow-hidden">
        <div className="overflow-y-auto border-r p-4">
          <div className="space-y-3">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  selected.id === item.id ? "bg-card" : "hover:bg-card/60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold">{item.title}</p>
                  <span className="text-muted-foreground shrink-0 text-xs">
                    {item.updatedAt}
                  </span>
                </div>
                <p className="text-muted-foreground mt-2 line-clamp-2 text-xs">
                  {item.preview}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="outline">{item.skill}</Badge>
                  <Badge variant="secondary">{item.workflow}</Badge>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-h-0 flex-col">
          <div className="flex h-14 shrink-0 items-center justify-between border-b px-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{selected.title}</p>
              <p className="text-muted-foreground truncate text-xs">
                {selected.workflow} · {selected.updatedAt}
              </p>
            </div>
            <Badge variant="outline" className="rounded-md">
              Chat
            </Badge>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-3xl space-y-5">
              {selected.messages.map((message, index) => (
                <StaticChatBubble
                  key={`${selected.id}-${index}`}
                  message={message}
                  onOpenDocument={onOpenDocument}
                />
              ))}
            </div>
          </div>
          <div className="border-t px-6 py-4">
            <SkillComposer
              className="mx-auto max-w-3xl"
              input={input}
              selectedSkill={selectedSkill}
              placeholder="输入 / 选择 skill，或继续这个历史对话"
              submitLabel="Run"
              onInputChange={setInput}
              onSkillChange={setSelectedSkill}
              onSubmit={submit}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function PreviewPanel({
  preview,
  onClose,
}: {
  preview: PreviewTarget;
  onClose: () => void;
}) {
  if (!preview) return null;

  return (
    <aside className="bg-background w-[420px] shrink-0 border-l">
      <div className="flex h-16 items-center justify-between border-b px-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {preview.kind === "document" ? "Document" : "Asset"}
          </p>
          <p className="text-muted-foreground truncate text-xs">
            {preview.kind}
          </p>
        </div>
        <Button size="icon-sm" variant="ghost" onClick={onClose}>
          <PanelRightClose />
        </Button>
      </div>
      <div className="h-[calc(100dvh-4rem)] overflow-y-auto p-4">
        {preview.kind === "document" && (
          <DocumentPreview document={preview.item} />
        )}
        {preview.kind === "asset" && <AssetPreview asset={preview.item} />}
      </div>
    </aside>
  );
}

function DocumentPreview({ document }: { document: WorkspaceDocument }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{document.title}</h2>
        <p className="text-muted-foreground mt-1 text-sm">{document.summary}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm">
          <Copy />
          Copy
        </Button>
        <Button variant="outline" size="sm">
          <Archive />
          Export
        </Button>
        <Button size="sm">
          <Edit3 />
          Edit
        </Button>
      </div>
      <Card className="rounded-lg py-4">
        <CardContent className="px-4">
          {document.table ? (
            <Table>
              <TableBody>
                {document.table.map((row, rowIndex) => (
                  <TableRow key={row.join("-")}>
                    {row.map((cell) =>
                      rowIndex === 0 ? (
                        <TableHead key={cell}>{cell}</TableHead>
                      ) : (
                        <TableCell key={cell}>{cell}</TableCell>
                      ),
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <pre className="text-foreground rounded-md text-sm leading-6 whitespace-pre-wrap">
              {document.content}
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AssetPreview({ asset }: { asset: Asset }) {
  const Icon = assetIcon(asset.type);
  return (
    <div className="space-y-4">
      <div className="bg-muted flex aspect-video items-center justify-center rounded-lg border">
        <Icon className="text-muted-foreground size-16" />
      </div>
      <div>
        <h2 className="text-lg font-semibold">{asset.name}</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {asset.description}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Metadata label="Type" value={asset.type} />
        <Metadata label="Modified" value={asset.modified} />
        <Metadata label="Size" value={asset.size} />
        <Metadata label="Status" value="Available" />
      </div>
    </div>
  );
}

function CopilotPanel() {
  const [input, setInput] = useState("");
  const [selectedSkill, setSelectedSkill] = useState<SkillOption | undefined>();
  const [lastSkill, setLastSkill] = useState<SkillOption | undefined>(
    skillOptions[2],
  );
  const [submitted, setSubmitted] = useState(false);
  const [hasAsked, setHasAsked] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim() && !selectedSkill) return;
    setLastSkill(selectedSkill);
    setHasAsked(true);
    setSubmitted(false);
    window.setTimeout(() => setSubmitted(true), 700);
    setInput("");
    setSelectedSkill(undefined);
  };

  return (
    <aside className="bg-background flex w-[360px] shrink-0 flex-col border-l">
      <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Copilot</p>
          <p className="text-muted-foreground truncate text-xs">
            Workspace chat
          </p>
        </div>
        <Badge variant="outline" className="rounded-md">
          Local
        </Badge>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {!hasAsked ? null : submitted ? (
            <>
              {lastSkill && (
                <div className="bg-card rounded-lg border p-3">
                  <SkillChip skill={lastSkill} />
                </div>
              )}
              <PlanCard compact />
              <ApprovalCard compact />
            </>
          ) : (
            <div className="bg-card rounded-lg border p-3">
              <LoadingLine label="正在分析当前页面" />
            </div>
          )}
        </div>
      </div>
      <div className="border-t p-3">
        <SkillComposer
          input={input}
          selectedSkill={selectedSkill}
          placeholder="输入 / 选择 skill"
          compact
          onInputChange={setInput}
          onSkillChange={setSelectedSkill}
          onSubmit={submit}
        />
      </div>
    </aside>
  );
}

function WorkspaceHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b px-6">
      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold">{title}</h1>
        <p className="text-muted-foreground truncate text-xs">{description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </header>
  );
}

function Metadata({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

function assetIcon(type: Asset["type"]) {
  switch (type) {
    case "Image":
      return Image;
    case "Video":
      return FileVideo;
    case "Audio":
      return FileAudio;
    case "Document":
      return FileText;
    case "File":
      return File;
  }
}
