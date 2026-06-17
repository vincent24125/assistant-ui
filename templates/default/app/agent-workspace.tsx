"use client";

import {
  type ComponentType,
  type ElementType,
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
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
  ArrowLeft,
  ArrowUp,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileSearch,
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
  Maximize2,
  Minimize2,
  MoreHorizontal,
  PanelRightClose,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  Upload,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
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

type PreviewItem =
  | { kind: "document"; item: WorkspaceDocument }
  | { kind: "asset"; item: Asset };
type PreviewTarget = PreviewItem | null;
type ResizablePanelHandle = {
  collapse: () => void;
  expand: () => void;
  getSize: () => {
    asPercentage: number;
    inPixels: number;
  };
  isCollapsed: () => boolean;
  resize: (size: number | string) => void;
};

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

const getPreviewKey = (preview: PreviewItem) =>
  `${preview.kind}:${preview.item.id}`;

const getPreviewTitle = (preview: PreviewItem) =>
  preview.kind === "document" ? preview.item.title : preview.item.name;

export function AgentWorkspace() {
  const [activeSection, setActiveSection] = useState<SectionId>("agent");
  const [preview, setPreview] = useState<PreviewTarget>(null);
  const [previewTabs, setPreviewTabs] = useState<PreviewItem[]>([]);
  const [expandedPreview, setExpandedPreview] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState(
    historyItems[0].id,
  );

  const changeSection = (section: SectionId) => {
    setActiveSection(section);
    setPreview(null);
    setPreviewTabs([]);
    setExpandedPreview(false);
  };

  const openHistoryTask = (task: string) => {
    const matchedHistory = historyItems.find((item) => item.title === task);
    setSelectedHistoryId(matchedHistory?.id ?? historyItems[0].id);
    changeSection("history");
  };

  const openPreview = (nextPreview: PreviewItem) => {
    setPreviewTabs((tabs) => {
      const exists = tabs.some(
        (tab) => getPreviewKey(tab) === getPreviewKey(nextPreview),
      );
      return exists ? tabs : [...tabs, nextPreview];
    });
    setPreview(nextPreview);
    setExpandedPreview(false);
  };

  const closePreviewTab = (target: PreviewItem) => {
    setPreviewTabs((tabs) => {
      const targetKey = getPreviewKey(target);
      const nextTabs = tabs.filter((tab) => getPreviewKey(tab) !== targetKey);

      if (preview && getPreviewKey(preview) === targetKey) {
        const targetIndex = tabs.findIndex(
          (tab) => getPreviewKey(tab) === targetKey,
        );
        const nextActive =
          nextTabs[targetIndex] ?? nextTabs[targetIndex - 1] ?? null;
        setPreview(nextActive);
        if (!nextActive) setExpandedPreview(false);
      }

      return nextTabs;
    });
  };

  const closePreview = () => {
    setPreview(null);
    setPreviewTabs([]);
    setExpandedPreview(false);
  };
  const openDocument = (document: WorkspaceDocument) =>
    openPreview({ kind: "document", item: document });
  const openAsset = (asset: Asset) =>
    openPreview({ kind: "asset", item: asset });

  return (
    <div className="bg-background text-foreground flex h-dvh overflow-hidden">
      <WorkspaceSidebar
        activeSection={activeSection}
        onSectionChange={changeSection}
        onOpenHistoryTask={openHistoryTask}
      />
      <ResizableWorkspace
        activeSection={activeSection}
        expandedPreview={expandedPreview}
        preview={preview}
        previewTabs={previewTabs}
        selectedHistoryId={selectedHistoryId}
        onOpenAsset={openAsset}
        onOpenDocument={openDocument}
        onClosePreview={closePreview}
        onClosePreviewTab={closePreviewTab}
        onExpandPreviewChange={setExpandedPreview}
        onPreviewChange={setPreview}
      />
    </div>
  );
}

function ResizableWorkspace({
  activeSection,
  expandedPreview,
  preview,
  previewTabs,
  selectedHistoryId,
  onOpenAsset,
  onOpenDocument,
  onClosePreview,
  onClosePreviewTab,
  onExpandPreviewChange,
  onPreviewChange,
}: {
  activeSection: SectionId;
  expandedPreview: boolean;
  preview: PreviewTarget;
  previewTabs: PreviewItem[];
  selectedHistoryId: string;
  onOpenAsset: (asset: Asset) => void;
  onOpenDocument: (document: WorkspaceDocument) => void;
  onClosePreview: () => void;
  onClosePreviewTab: (preview: PreviewItem) => void;
  onExpandPreviewChange: (expanded: boolean) => void;
  onPreviewChange: (preview: PreviewItem) => void;
}) {
  const showCopilot =
    !expandedPreview && !preview && activeSection === "workflow";
  const rightPanel =
    preview && !expandedPreview ? (
      <PreviewPanel
        preview={preview}
        tabs={previewTabs}
        onClose={onClosePreview}
        onCloseTab={onClosePreviewTab}
        onExpandChange={onExpandPreviewChange}
        onPreviewChange={onPreviewChange}
      />
    ) : showCopilot ? (
      <CopilotPanel />
    ) : null;
  const hasRightPanel = Boolean(rightPanel);
  const rightPanelRef = useRef<ResizablePanelHandle | null>(null);

  const main = (
    <main className="h-full min-w-0 overflow-hidden">
      {preview && expandedPreview ? (
        <PreviewPanel
          expanded
          preview={preview}
          tabs={previewTabs}
          onClose={onClosePreview}
          onCloseTab={onClosePreviewTab}
          onExpandChange={onExpandPreviewChange}
          onPreviewChange={onPreviewChange}
        />
      ) : activeSection === "agent" ? (
        <AgentPage onOpenDocument={onOpenDocument} />
      ) : activeSection === "workflow" ? (
        <WorkflowPage />
      ) : activeSection === "assets" ? (
        <AssetsPage onOpenAsset={onOpenAsset} />
      ) : (
        <HistoryPage
          selectedHistoryId={selectedHistoryId}
          onOpenDocument={onOpenDocument}
        />
      )}
    </main>
  );

  return (
    <ResizablePanelGroup className="min-w-0 flex-1" orientation="horizontal">
      <ResizablePanel defaultSize="100%" minSize="36%">
        {main}
      </ResizablePanel>
      {hasRightPanel && (
        <>
          <ResizableHandle className="z-10 -mx-1 w-2 bg-transparent after:hidden hover:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0" />
          <ResizablePanel
            panelRef={rightPanelRef}
            defaultSize={preview ? "36%" : "28%"}
            minSize={preview ? "26%" : "22%"}
            maxSize={preview ? "58%" : "38%"}
          >
            <div className="h-full min-w-0 overflow-hidden border-l">
              {rightPanel}
            </div>
          </ResizablePanel>
        </>
      )}
    </ResizablePanelGroup>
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
        description="Review workflow canvases and local run states."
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
          New workflow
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
          category === "All" || `${asset.type}s` === category;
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
        <Button variant="outline" size="sm">
          <Upload />
          Upload
        </Button>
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
  const Icon = assetIconByType(asset.type);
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
  const [input, setInput] = useState("");
  const [selectedSkill, setSelectedSkill] = useState<SkillOption | undefined>();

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
    <section
      className="aui-root aui-thread-root bg-background @container flex h-full flex-col"
      style={{
        ["--thread-max-width" as string]: "44rem",
        ["--composer-padding" as string]: "8px",
      }}
    >
      <div
        data-slot="aui_thread-viewport"
        className="[&::-webkit-scrollbar-track]:bg-background relative flex flex-1 [scrollbar-color:var(--muted-foreground)_var(--background)] flex-col overflow-x-auto overflow-y-scroll scroll-smooth"
      >
        <div className="mx-auto flex w-full max-w-(--thread-max-width) flex-1 flex-col px-4 pt-4">
          <div
            data-slot="aui_message-group"
            className="mb-14 flex flex-col gap-y-6"
          >
            {selected.messages.map((message, index) => (
              <StaticChatBubble
                key={`${selected.id}-${index}`}
                message={message}
                onOpenDocument={onOpenDocument}
              />
            ))}
          </div>
          <div className="aui-thread-viewport-footer bg-background sticky bottom-0 mt-auto flex flex-col gap-4 overflow-visible rounded-t-xl pb-4 md:pb-6">
            <SkillComposer
              input={input}
              selectedSkill={selectedSkill}
              placeholder="Send a message..."
              submitLabel="Send"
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
  expanded = false,
  preview,
  tabs,
  onClose,
  onCloseTab,
  onExpandChange,
  onPreviewChange,
}: {
  expanded?: boolean;
  preview: PreviewTarget;
  tabs: PreviewItem[];
  onClose: () => void;
  onCloseTab: (preview: PreviewItem) => void;
  onExpandChange: (expanded: boolean) => void;
  onPreviewChange: (preview: PreviewItem) => void;
}) {
  if (!preview) return null;

  const title = getPreviewTitle(preview);
  const activeKey = getPreviewKey(preview);
  const visibleTabs = tabs.length > 0 ? tabs : [preview];

  return (
    <aside className="bg-background relative flex h-full min-w-0 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {visibleTabs.map((tab) => {
            const tabKey = getPreviewKey(tab);
            const active = tabKey === activeKey;
            return (
              <div
                key={tabKey}
                className={cn(
                  "group/file-tab flex h-8 max-w-72 min-w-0 shrink-0 items-center gap-2 rounded-lg px-3 text-sm transition-colors",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <button
                  type="button"
                  aria-label={`Close ${getPreviewTitle(tab)}`}
                  onClick={() => onCloseTab(tab)}
                  className="hover:bg-primary hover:text-primary-foreground -ms-1 grid size-5 shrink-0 place-items-center rounded-full transition-colors"
                >
                  <span className="col-start-1 row-start-1 opacity-100 transition-opacity group-hover/file-tab:opacity-0">
                    {tab.kind === "document" ? (
                      <FileText className="size-4" />
                    ) : (
                      <AssetTabIcon preview={tab} />
                    )}
                  </span>
                  <X className="col-start-1 row-start-1 size-3.5 opacity-0 transition-opacity group-hover/file-tab:opacity-100" />
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewChange(tab)}
                  className="min-w-0 flex-1 truncate text-left font-medium"
                >
                  {getPreviewTitle(tab)}
                </button>
              </div>
            );
          })}
        </div>
        <Button variant="ghost" size="icon-sm" className="rounded-md">
          <Plus />
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-md"
            onClick={() => onExpandChange(!expanded)}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onClose}>
            <PanelRightClose />
          </Button>
        </div>
      </div>
      <div className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        {expanded ? (
          <div className="text-muted-foreground flex min-w-0 flex-1 items-center gap-2 text-sm">
            <span className="truncate">agent_workbench</span>
            <span>/</span>
            <span className="truncate">outputs</span>
            <span>/</span>
            <span className="text-foreground truncate font-semibold">
              {title}
            </span>
          </div>
        ) : (
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
            {title}
          </h2>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-md">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem>
              <Download />
              Download
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {preview.kind === "document" && (
          <DocumentPreview document={preview.item} expanded={expanded} />
        )}
        {preview.kind === "asset" && <AssetPreview asset={preview.item} />}
      </div>
      {expanded && <ExpandedFollowUpComposer />}
    </aside>
  );
}

function AssetTabIcon({
  preview,
}: {
  preview: Extract<PreviewTarget, { kind: "asset" }>;
}) {
  const Icon = assetIconByType(preview.item.type);
  return <Icon className="size-4 shrink-0" />;
}

function DocumentPreview({
  document,
  expanded = false,
}: {
  document: WorkspaceDocument;
  expanded?: boolean;
}) {
  return (
    <div
      className={cn(
        "px-8 py-8",
        expanded ? "max-w-5xl pb-40" : "mx-auto max-w-3xl",
      )}
    >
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
        <MarkdownDocument content={document.content} />
      )}
    </div>
  );
}

function MarkdownDocument({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <article className="space-y-4 text-base leading-8">
      {lines.map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-2" />;

        if (line.startsWith("# ")) {
          return (
            <h1
              key={index}
              className="mb-6 text-3xl font-semibold tracking-normal"
            >
              {line.slice(2)}
            </h1>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h2
              key={index}
              className="pt-4 text-xl font-semibold tracking-normal"
            >
              {line.slice(3)}
            </h2>
          );
        }
        if (line.startsWith("- ")) {
          return (
            <div key={index} className="flex gap-3 pl-4">
              <span className="mt-0.5">-</span>
              <p>{renderInlineMarkdown(line.slice(2))}</p>
            </div>
          );
        }

        return <p key={index}>{renderInlineMarkdown(line)}</p>;
      })}
    </article>
  );
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="bg-muted rounded-md px-1.5 py-0.5 font-mono text-sm"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <span key={index}>{part}</span>;
  });
}

function AssetPreview({ asset }: { asset: Asset }) {
  const Icon = assetIconByType(asset.type);
  return (
    <div className="mx-auto max-w-3xl px-8 py-8">
      <div className="bg-muted/50 flex aspect-video items-center justify-center rounded-lg border">
        <Icon className="text-muted-foreground size-20" />
      </div>
      <div className="mt-6">
        <h2 className="text-2xl font-semibold">{asset.name}</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {asset.description}
        </p>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Metadata label="Type" value={asset.type} />
        <Metadata label="Modified" value={asset.modified} />
        <Metadata label="Size" value={asset.size} />
        <Metadata label="Status" value="Available" />
      </div>
    </div>
  );
}

function ExpandedFollowUpComposer() {
  return (
    <div className="pointer-events-none absolute right-0 bottom-5 left-0 z-20 flex justify-center px-6">
      <div className="bg-background pointer-events-auto flex min-h-24 w-full max-w-3xl flex-col justify-between rounded-3xl border p-2 shadow-[0_4px_16px_-8px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]">
        <Textarea
          rows={1}
          placeholder="Send a message..."
          className="placeholder:text-muted-foreground/80 max-h-24 min-h-10 resize-none border-0 bg-transparent px-2.5 py-1 text-base shadow-none focus-visible:ring-0"
        />
        <div className="flex items-center justify-between">
          <TooltipIconButton
            tooltip="Add attachment"
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
          >
            <Plus />
          </TooltipIconButton>
          <TooltipIconButton
            tooltip="Send"
            type="button"
            className="rounded-full"
          >
            <ArrowUp className="size-4.5" />
          </TooltipIconButton>
        </div>
      </div>
    </div>
  );
}

function CopilotAssistantTurn({ children }: { children: ReactNode }) {
  return (
    <div
      data-slot="aui_assistant-message-root"
      data-role="assistant"
      className="fade-in slide-in-from-bottom-1 animate-in relative duration-150"
    >
      <div
        data-slot="aui_assistant-message-content"
        className="text-foreground space-y-3 px-2 leading-relaxed wrap-break-word"
      >
        {children}
      </div>
    </div>
  );
}

function CopilotSkillTurn({ skill }: { skill: SkillOption }) {
  return (
    <div
      data-slot="aui_user-message-root"
      data-role="user"
      className="fade-in slide-in-from-bottom-1 animate-in grid auto-rows-auto grid-cols-[minmax(40px,1fr)_auto] content-start gap-y-2 px-2 duration-150 [&:where(>*)]:col-start-2"
    >
      <div className="aui-user-message-content-wrapper relative col-start-2 min-w-0">
        <div className="aui-user-message-content bg-muted text-foreground rounded-xl px-3 py-2">
          <SkillChip skill={skill} />
        </div>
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
    <aside className="bg-background flex h-full min-w-0 flex-col">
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
        <div data-slot="aui_message-group" className="flex flex-col gap-y-4">
          {!hasAsked ? null : submitted ? (
            <>
              {lastSkill && <CopilotSkillTurn skill={lastSkill} />}
              <CopilotAssistantTurn>
                <PlanCard compact />
                <ApprovalCard compact />
              </CopilotAssistantTurn>
            </>
          ) : (
            <CopilotAssistantTurn>
              <LoadingLine label="正在分析当前页面" />
            </CopilotAssistantTurn>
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

function assetIconByType(type: Asset["type"]) {
  switch (type) {
    case "Image":
      return Image;
    case "Video":
      return FileVideo;
    case "Audio":
      return FileAudio;
    case "Document":
      return FileText;
  }
}
