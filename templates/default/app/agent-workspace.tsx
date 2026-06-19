"use client";

import {
  type ComponentType,
  type CSSProperties,
  type ElementType,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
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
  Minus,
  Minimize2,
  MoreHorizontal,
  PanelRightClose,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  UploadCloud,
  Upload,
  WorkflowIcon,
  X,
} from "lucide-react";
import { Badge as AssistantBadge } from "@/components/assistant-ui/badge";
import {
  CopilotAssistantTurn,
  CopilotComposer,
  CopilotUserTurn,
} from "@/components/assistant-ui/copilot";
import { File as AssistantFile } from "@/components/assistant-ui/file";
import { Thread } from "@/components/assistant-ui/thread";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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

type WorkflowNodeKind =
  | "asset-image"
  | "video-generation"
  | "video-stitch"
  | "agent"
  | "image-prompt"
  | "audio-prompt";

type WorkflowCanvasNode = {
  id: string;
  kind: WorkflowNodeKind;
  title: string;
  label: string;
  meta: string;
  x: number;
  y: number;
  filename?: string;
};

const navIcons: Record<SectionId, ElementType> = {
  agent: Bot,
  workflow: WorkflowIcon,
  assets: Folder,
  history: History,
};

const workflowNodeIconClassName =
  "bg-muted text-muted-foreground border-border";
const workflowNodeBadgeClassName =
  "border-border bg-background text-foreground";
const workflowNodePortClassName = "border-blue-500";

const initialWorkflowCanvasNodes: WorkflowCanvasNode[] = [
  {
    id: "asset-1",
    kind: "asset-image",
    title: "女生1",
    label: "[资产-image]",
    meta: "图片",
    x: 180,
    y: 260,
  },
  {
    id: "video-1",
    kind: "video-generation",
    title: "生成视频 1",
    label: "[Op-remote]",
    meta: "片段",
    x: 580,
    y: 220,
  },
  {
    id: "stitch-1",
    kind: "video-stitch",
    title: "视频片段拼接",
    label: "[Op-local]",
    meta: "成片",
    x: 1080,
    y: 430,
    filename: "video-only-cut.mp4",
  },
  {
    id: "stitch-2",
    kind: "video-stitch",
    title: "Video segment stitch 4",
    label: "[Op-local]",
    meta: "成片",
    x: 300,
    y: 560,
    filename: "cut.mp4",
  },
];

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

const clampCanvasZoom = (zoom: number) => Math.min(1.6, Math.max(0.25, zoom));

const getNextCanvasZoom = (zoom: number, delta: number) =>
  clampCanvasZoom(Number((zoom + delta).toFixed(2)));

function zoomCanvasViewport({
  event,
  viewport,
  currentZoom,
  nextZoom,
}: {
  event: WheelEvent<HTMLDivElement>;
  viewport: HTMLDivElement;
  currentZoom: number;
  nextZoom: number;
}) {
  const bounds = viewport.getBoundingClientRect();
  const offsetX = event.clientX - bounds.left;
  const offsetY = event.clientY - bounds.top;
  const canvasX = (viewport.scrollLeft + offsetX) / currentZoom;
  const canvasY = (viewport.scrollTop + offsetY) / currentZoom;

  viewport.scrollLeft = canvasX * nextZoom - offsetX;
  viewport.scrollTop = canvasY * nextZoom - offsetY;
}

export function AgentWorkspace() {
  const [activeSection, setActiveSection] = useState<SectionId>("agent");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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
        collapsed={sidebarCollapsed}
        onSectionChange={changeSection}
        onCollapsedChange={setSidebarCollapsed}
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
  const [workflowCanvasOpen, setWorkflowCanvasOpen] = useState(false);
  const [copilotCollapsed, setCopilotCollapsed] = useState(false);
  const showCopilot =
    !expandedPreview &&
    !preview &&
    activeSection === "workflow" &&
    !workflowCanvasOpen &&
    !copilotCollapsed;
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
      <CopilotPanel onCollapse={() => setCopilotCollapsed(true)} />
    ) : null;
  const hasRightPanel = Boolean(rightPanel);
  const rightPanelRef = useRef<ResizablePanelHandle | null>(null);
  const mainPanelDefaultSize = hasRightPanel
    ? preview
      ? "66%"
      : "74%"
    : "100%";
  const mainPanelMinSize =
    hasRightPanel && activeSection === "workflow" ? "58%" : "36%";
  const rightPanelDefaultSize = preview ? "34%" : "26%";
  const rightPanelMinSize = preview ? "24%" : "18%";
  const rightPanelMaxSize = preview ? "46%" : "32%";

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
        <WorkflowPage
          copilotCollapsed={copilotCollapsed}
          onCanvasOpenChange={setWorkflowCanvasOpen}
          onExpandCopilot={() => setCopilotCollapsed(false)}
        />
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
      <ResizablePanel
        defaultSize={mainPanelDefaultSize}
        minSize={mainPanelMinSize}
      >
        {main}
      </ResizablePanel>
      {hasRightPanel && (
        <>
          <ResizableHandle className="z-10 -mx-1 w-2 bg-transparent after:hidden hover:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0" />
          <ResizablePanel
            panelRef={rightPanelRef}
            defaultSize={rightPanelDefaultSize}
            minSize={rightPanelMinSize}
            maxSize={rightPanelMaxSize}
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
  collapsed,
  onSectionChange,
  onCollapsedChange,
  onOpenHistoryTask,
}: {
  activeSection: SectionId;
  collapsed: boolean;
  onSectionChange: (section: SectionId) => void;
  onCollapsedChange: (collapsed: boolean) => void;
  onOpenHistoryTask: (task: string) => void;
}) {
  if (collapsed) {
    return (
      <aside className="bg-sidebar text-sidebar-foreground flex w-16 shrink-0 flex-col items-center border-r">
        <div className="flex h-16 w-full items-center justify-center border-b">
          <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
            <Sparkles className="size-4" />
          </div>
        </div>
        <div className="flex w-full flex-col items-center gap-2 p-2">
          <TooltipIconButton
            tooltip="Expand sidebar"
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-md"
            onClick={() => onCollapsedChange(false)}
          >
            <PanelLeftOpen />
          </TooltipIconButton>
          <TooltipIconButton
            tooltip="New task"
            type="button"
            size="icon-sm"
            className="rounded-md"
          >
            <Plus />
          </TooltipIconButton>
        </div>
        <nav className="flex w-full flex-col items-center gap-1 px-2">
          {sections.map((section) => {
            const Icon = navIcons[section.id];
            const active = section.id === activeSection;
            return (
              <TooltipIconButton
                key={section.id}
                tooltip={section.label}
                type="button"
                variant={active ? "secondary" : "ghost"}
                size="icon-sm"
                className="rounded-md"
                onClick={() => onSectionChange(section.id)}
              >
                <Icon />
              </TooltipIconButton>
            );
          })}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="bg-sidebar text-sidebar-foreground flex w-16 shrink-0 flex-col border-r xl:w-56 2xl:w-64">
      <div className="flex h-16 items-center justify-center gap-2.5 border-b px-2 xl:justify-start xl:px-3">
        <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
          <Sparkles className="size-4" />
        </div>
        <div className="hidden min-w-0 flex-1 xl:block">
          <p className="truncate text-sm font-semibold">Agent Workbench</p>
          <p className="text-muted-foreground truncate text-xs">
            Local prototype
          </p>
        </div>
        <TooltipIconButton
          tooltip="Collapse sidebar"
          type="button"
          variant="ghost"
          size="icon-sm"
          className="hidden rounded-md xl:inline-flex"
          onClick={() => onCollapsedChange(true)}
        >
          <PanelLeftClose />
        </TooltipIconButton>
      </div>
      <div className="p-2.5">
        <Button className="w-full justify-center xl:justify-start" size="sm">
          <Plus />
          <span className="hidden xl:inline">New task</span>
        </Button>
      </div>
      <nav className="space-y-1 px-2.5">
        {sections.map((section) => {
          const Icon = navIcons[section.id];
          const active = section.id === activeSection;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onSectionChange(section.id)}
              className={`flex h-9 w-full items-center justify-center gap-2 rounded-md px-3 text-sm transition-colors xl:justify-start ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span className="hidden xl:inline">{section.label}</span>
            </button>
          );
        })}
      </nav>
      <Separator className="my-4" />
      <div className="hidden min-h-0 flex-1 overflow-y-auto px-2.5 pb-4 xl:block">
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
    <CopilotComposer.Root
      onSubmit={onSubmit}
      className={className}
      compact={compact}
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
      <CopilotComposer.Shell compact={compact}>
        {selectedSkill && (
          <CopilotComposer.AttachmentSlot>
            <SkillChip
              skill={selectedSkill}
              onRemove={() => onSkillChange(undefined)}
            />
          </CopilotComposer.AttachmentSlot>
        )}
        <CopilotComposer.InputSlot>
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
        </CopilotComposer.InputSlot>
        <CopilotComposer.Action>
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
        </CopilotComposer.Action>
      </CopilotComposer.Shell>
    </CopilotComposer.Root>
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

function WorkflowPage({
  copilotCollapsed,
  onCanvasOpenChange,
  onExpandCopilot,
}: {
  copilotCollapsed: boolean;
  onCanvasOpenChange?: (open: boolean) => void;
  onExpandCopilot: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(
    null,
  );
  const [workflowMode, setWorkflowMode] = useState<"edit" | "workbench">(
    "edit",
  );
  const newWorkflow = useMemo(
    () => ({
      ...workflows[0],
      id: "wf-new",
      name: "Untitled Workflow",
      description: "Draft workflow canvas with local node and asset states.",
      lastEdited: "Now",
      status: "Draft" as const,
      steps: [],
    }),
    [],
  );
  const filtered = workflows.filter((workflow) =>
    workflow.name.toLowerCase().includes(query.toLowerCase()),
  );
  const openWorkflowEditor = () => setWorkflowMode("edit");

  useEffect(() => {
    onCanvasOpenChange?.(false);
  }, [onCanvasOpenChange, selectedWorkflow, workflowMode]);

  if (selectedWorkflow) {
    if (workflowMode === "workbench") {
      return (
        <WorkflowRunWorkbench
          workflow={selectedWorkflow}
          onBack={() => setSelectedWorkflow(null)}
          onEdit={openWorkflowEditor}
        />
      );
    }

    return (
      <WorkflowCanvas
        workflow={selectedWorkflow}
        copilotCollapsed={copilotCollapsed}
        onBack={() => setSelectedWorkflow(null)}
        onExpandCopilot={onExpandCopilot}
        onWorkbench={() => setWorkflowMode("workbench")}
      />
    );
  }

  return (
    <section className="flex h-full flex-col">
      <WorkspaceHeader
        title="Workflow"
        description="Review workflow canvases and local run states."
      >
        {copilotCollapsed && (
          <Button variant="outline" size="sm" onClick={onExpandCopilot}>
            <Bot />
            Copilot
          </Button>
        )}
        <div className="relative w-64">
          <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search workflows"
            className="pl-9"
          />
        </div>
        <Button
          onClick={() => {
            setWorkflowMode("edit");
            setSelectedWorkflow(newWorkflow);
          }}
        >
          <Plus />
          New workflow
        </Button>
      </WorkspaceHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 2xl:p-6">
        <div className="grid grid-cols-3 gap-x-4 gap-y-6 2xl:gap-x-5 2xl:gap-y-7">
          {filtered.map((workflow) => (
            <WorkflowCard
              key={workflow.id}
              workflow={workflow}
              onOpen={() => {
                setWorkflowMode("edit");
                setSelectedWorkflow(workflow);
              }}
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
    <article className="group">
      <div
        className={cn(
          "relative aspect-[1.72] w-full overflow-hidden rounded-lg",
          "bg-muted shadow-sm ring-1 ring-black/5 transition duration-200",
          "group-hover:shadow-md",
          workflow.preview.background,
        )}
      >
        <button
          type="button"
          onClick={onOpen}
          className="focus-visible:ring-ring absolute inset-0 z-10 rounded-lg focus-visible:ring-2 focus-visible:outline-none"
          aria-label={`Open ${workflow.name}`}
        />
        <img
          src={workflow.preview.imageUrl}
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-r from-black/15 via-transparent to-black/15" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              className="text-foreground absolute top-3 right-3 z-20 bg-white/95 opacity-0 shadow-sm ring-1 ring-black/10 transition-opacity group-hover:opacity-100 hover:bg-white data-[state=open]:opacity-100"
              aria-label={`${workflow.name} menu`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="w-44"
            onClick={(event) => event.stopPropagation()}
          >
            <DropdownMenuItem>Open in New Tab</DropdownMenuItem>
            <DropdownMenuItem>Copy Link</DropdownMenuItem>
            <DropdownMenuItem>Duplicate</DropdownMenuItem>
            <DropdownMenuItem>Rename</DropdownMenuItem>
            <DropdownMenuItem>Share</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-3">
        <h3 className="line-clamp-1 text-sm font-semibold tracking-normal">
          {workflow.name}
        </h3>
        <p className="text-muted-foreground mt-1 line-clamp-1 text-xs">
          Updated {workflow.lastEdited.toLowerCase()} · {workflow.owner}
        </p>
      </div>
    </article>
  );
}

function WorkflowCanvas({
  workflow,
  copilotCollapsed,
  onBack,
  onExpandCopilot,
  onWorkbench,
}: {
  workflow: Workflow;
  copilotCollapsed: boolean;
  onBack: () => void;
  onExpandCopilot: () => void;
  onWorkbench: () => void;
}) {
  const editViewportRef = useRef<HTMLDivElement | null>(null);
  const [canvasZoom, setCanvasZoom] = useState(1);

  const zoomCanvasWithWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;

    event.preventDefault();
    const viewport = editViewportRef.current;
    if (!viewport) return;

    const delta = event.deltaY > 0 ? -0.08 : 0.08;
    const nextZoom = getNextCanvasZoom(canvasZoom, delta);
    if (nextZoom === canvasZoom) return;

    zoomCanvasViewport({
      event,
      viewport,
      currentZoom: canvasZoom,
      nextZoom,
    });
    setCanvasZoom(nextZoom);
  };

  return (
    <section className="bg-background flex h-full flex-col">
      <WorkflowCanvasTopBar
        workflow={workflow}
        copilotCollapsed={copilotCollapsed}
        onExpandCopilot={onExpandCopilot}
        onWorkbench={onWorkbench}
      />
      <div className="flex h-12 shrink-0 items-center gap-2 border-b px-6 text-sm">
        <button
          type="button"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="size-4" />
          Workflow list
        </button>
        <span className="text-muted-foreground">/</span>
        <span className="truncate font-semibold">{workflow.name}</span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[clamp(220px,22vw,280px)_minmax(520px,1fr)] overflow-auto xl:overflow-hidden">
        <WorkflowCanvasLibrary />
        <div
          ref={editViewportRef}
          onWheel={zoomCanvasWithWheel}
          className="min-h-0 overflow-auto"
        >
          <div
            className="origin-top-left"
            style={{
              transform: `scale(${canvasZoom})`,
              width: `${100 / canvasZoom}%`,
              height: `${100 / canvasZoom}%`,
            }}
          >
            <WorkflowCanvasBoard
              zoom={canvasZoom}
              initialNodes={
                workflow.id === "wf-new" ? [] : initialWorkflowCanvasNodes
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkflowRunWorkbench({
  workflow,
  onBack,
  onEdit,
}: {
  workflow: Workflow;
  onBack: () => void;
  onEdit: () => void;
}) {
  const filters = [
    "全部",
    "运行中",
    "待审",
    "等待上游",
    "完成",
    "失败",
    "拒绝",
    "已取消",
    "已过期",
  ];

  return (
    <section className="bg-background flex h-full flex-col">
      <WorkflowCanvasTopBar
        workflow={workflow}
        mode="workbench"
        onEdit={onEdit}
      />
      <div className="flex h-12 shrink-0 items-center gap-2 border-b px-6 text-sm">
        <button
          type="button"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="size-4" />
          Workflow list
        </button>
        <span className="text-muted-foreground">/</span>
        <span className="font-semibold">执行记录</span>
      </div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">执行记录</h2>
          <div className="flex items-center gap-2">
            <div className="bg-muted flex rounded-lg p-1">
              {filters.map((filter) => (
                <Button
                  key={filter}
                  variant={filter === "全部" ? "secondary" : "ghost"}
                  size="sm"
                >
                  {filter}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm">
              <ArrowLeft className="-rotate-45" />
              刷新
            </Button>
          </div>
        </div>
        <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed">
          <p className="text-muted-foreground text-sm">还没有实例。</p>
          <Button variant="ghost" onClick={onEdit}>
            编辑流程
            <ArrowUp className="rotate-90" />
          </Button>
        </div>
      </main>
    </section>
  );
}

function WorkflowCanvasTopBar({
  workflow,
  copilotCollapsed = false,
  mode = "edit",
  onEdit,
  onExpandCopilot,
  onWorkbench,
}: {
  workflow: Workflow;
  copilotCollapsed?: boolean;
  mode?: "edit" | "workbench";
  onEdit?: () => void;
  onExpandCopilot?: () => void;
  onWorkbench?: () => void;
}) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 overflow-hidden border-b px-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex min-w-0 shrink items-center gap-3">
          <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md font-semibold">
            P
          </div>
          <h1 className="max-w-44 truncate text-base font-semibold xl:max-w-none">
            Workflow Workbench
          </h1>
        </div>
        <Badge
          variant="outline"
          className="hidden h-9 max-w-56 shrink truncate rounded-md px-3 text-sm lg:inline-flex 2xl:max-w-72"
        >
          Template: pure video generation
        </Badge>
        <div className="hidden shrink-0 items-center gap-2 text-xs xl:flex">
          <WorkflowIcon className="text-muted-foreground size-4" />
          <span className="text-muted-foreground">Service account</span>
        </div>
        <div className="hidden items-center gap-2 2xl:flex">
          <ToolbarMetric label="Reserved credits" value="0" />
          <ToolbarMetric label="Available credits" value="4,128.75" />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {mode === "workbench" ? (
          <Button onClick={onEdit}>
            <WorkflowIcon />
            编辑流程
          </Button>
        ) : (
          <>
            <Button variant="outline" size="sm" className="hidden xl:flex">
              <Folder />
              06/18, 08:47:40 PM
            </Button>
            <Button variant="outline" size="sm">
              <span className="size-2 rounded-full bg-amber-500" />
              Save
            </Button>
            <Button variant="outline" size="sm">
              <Play />
              Run
            </Button>
            <div className="bg-muted flex h-9 min-w-12 items-center justify-center rounded-md px-3 text-sm font-semibold">
              {workflow.steps.length || 1}
            </div>
            <Button onClick={onWorkbench} size="sm">
              <WorkflowIcon />
              工作台
            </Button>
            {copilotCollapsed && (
              <Button variant="outline" size="sm" onClick={onExpandCopilot}>
                <Bot />
                Copilot
              </Button>
            )}
          </>
        )}
      </div>
    </header>
  );
}

function WorkflowCanvasBoard({
  zoom,
  initialNodes = initialWorkflowCanvasNodes,
}: {
  zoom: number;
  initialNodes?: WorkflowCanvasNode[];
}) {
  const [nodes, setNodes] = useState<WorkflowCanvasNode[]>(initialNodes);

  const addNode = (
    kind: WorkflowNodeKind,
    clientX: number,
    clientY: number,
    target: EventTarget | null,
  ) => {
    const board =
      target instanceof HTMLElement
        ? target.closest("[data-workflow-board]")
        : null;
    const rect = board?.getBoundingClientRect();
    const droppedX = rect ? (clientX - rect.left) / zoom : 560;
    const droppedY = rect ? (clientY - rect.top) / zoom : 320;
    const node = createWorkflowCanvasNode(kind, droppedX, droppedY);

    setNodes((items) => [...items, node]);
  };

  const removeNode = (id: string) => {
    setNodes((items) => items.filter((item) => item.id !== id));
  };

  return (
    <div
      data-workflow-board
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const kind = event.dataTransfer.getData("application/x-workflow-node");
        if (!isWorkflowNodeKind(kind)) return;
        addNode(kind, event.clientX, event.clientY, event.target);
      }}
      className="relative min-h-[2400px] min-w-[3200px] bg-[#fbfbfb] bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] bg-[length:22px_22px]"
    >
      {nodes.length === 0 && <WorkflowEmptyCanvasHint />}
      {nodes.map((node) => (
        <WorkflowCanvasNodeRenderer
          key={node.id}
          node={node}
          onRemove={() => removeNode(node.id)}
        />
      ))}
    </div>
  );
}

function isWorkflowNodeKind(value: string): value is WorkflowNodeKind {
  return [
    "asset-image",
    "video-generation",
    "video-stitch",
    "agent",
    "image-prompt",
    "audio-prompt",
  ].includes(value);
}

function createWorkflowCanvasNode(
  kind: WorkflowNodeKind,
  x: number,
  y: number,
): WorkflowCanvasNode {
  const id = `${kind}-${Date.now()}`;
  const safeX = Math.max(24, Math.round(x - 160));
  const safeY = Math.max(24, Math.round(y - 32));

  switch (kind) {
    case "asset-image":
      return {
        id,
        kind,
        title: "女生1",
        label: "[资产-image]",
        meta: "图片",
        x: safeX,
        y: safeY,
      };
    case "video-generation":
      return {
        id,
        kind,
        title: "生成视频",
        label: "[Op-remote]",
        meta: "片段",
        x: safeX,
        y: safeY,
      };
    case "video-stitch":
      return {
        id,
        kind,
        title: "视频片段拼接",
        label: "[Op-local]",
        meta: "成片",
        x: safeX,
        y: safeY,
        filename: "video-only-cut.mp4",
      };
    case "image-prompt":
      return {
        id,
        kind,
        title: "写图片描述",
        label: "[Agent]",
        meta: "图片",
        x: safeX,
        y: safeY,
      };
    case "audio-prompt":
      return {
        id,
        kind,
        title: "写音频描述",
        label: "[Agent]",
        meta: "音频",
        x: safeX,
        y: safeY,
      };
    case "agent":
      return {
        id,
        kind,
        title: "Agent 节点",
        label: "[Agent]",
        meta: "Agent",
        x: safeX,
        y: safeY,
      };
  }
}

function WorkflowCanvasNodeRenderer({
  node,
  onRemove,
}: {
  node: WorkflowCanvasNode;
  onRemove: () => void;
}) {
  const className = "absolute";
  const style = { left: node.x, top: node.y };

  switch (node.kind) {
    case "asset-image":
      return (
        <CanvasAssetNode
          node={node}
          onRemove={onRemove}
          className={className}
          style={style}
        />
      );
    case "video-generation":
      return (
        <CanvasVideoNode
          node={node}
          onRemove={onRemove}
          className={className}
          style={style}
        />
      );
    case "video-stitch":
      return (
        <CanvasStitchNode
          node={node}
          onRemove={onRemove}
          className={className}
          style={style}
        />
      );
    case "agent":
    case "image-prompt":
    case "audio-prompt":
      return (
        <CanvasAgentNode
          node={node}
          onRemove={onRemove}
          className={className}
          style={style}
        />
      );
  }
}

function WorkflowEmptyCanvasHint() {
  return (
    <div className="text-muted-foreground pointer-events-none absolute top-[280px] left-[460px] w-[520px] text-center text-xl leading-10">
      <p>
        从左侧拖入
        <span className="border-border bg-background text-foreground mx-2 inline-flex rounded-md border px-2 py-1 font-medium shadow-xs">
          资产
        </span>
        或
        <span className="border-border bg-background text-foreground mx-2 inline-flex rounded-md border px-2 py-1 font-medium shadow-xs">
          节点
        </span>
        搭建工作流
      </p>
      <p>
        也可以在右侧和
        <span className="border-border bg-background text-foreground mx-2 inline-flex rounded-md border px-2 py-1 font-medium shadow-xs">
          Copilot
        </span>
        描述需求，让它帮你整理成可执行流程
      </p>
    </div>
  );
}

function WorkflowCanvasLibrary() {
  const [tab, setTab] = useState<"nodes" | "assets">("nodes");
  const nodeItems = [
    {
      title: "生成视频",
      detail: "逐段生成",
      icon: GitBranch,
      status: "Op-remote",
      kind: "video-generation" as const,
    },
    {
      title: "视频片段拼接",
      detail: "按段拼接",
      icon: FileCheck2,
      status: "Op-local",
      kind: "video-stitch" as const,
    },
    {
      title: "Agent 节点",
      detail: "稍后可用",
      icon: Bot,
      status: "Agent",
      kind: "agent" as const,
    },
    {
      title: "写图片描述",
      detail: "稍后可用",
      icon: Image,
      status: "Agent",
      kind: "image-prompt" as const,
    },
    {
      title: "写音频描述",
      detail: "稍后可用",
      icon: FileAudio,
      status: "Agent",
      kind: "audio-prompt" as const,
    },
  ];

  return (
    <aside className="bg-background flex min-h-0 min-w-0 flex-col border-r">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
        <Button
          type="button"
          variant={tab === "nodes" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setTab("nodes")}
        >
          节点
        </Button>
        <Button
          type="button"
          variant={tab === "assets" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setTab("assets")}
        >
          资产
        </Button>
      </div>
      <div className="shrink-0 border-b p-3">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
          <Input
            readOnly
            className="h-9 pl-9"
            placeholder={
              tab === "nodes"
                ? "搜索角色库 / 节点模板"
                : "搜索资产区 / 全局素材库"
            }
          />
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {tab === "nodes" ? (
          <div className="space-y-2 p-3">
            {nodeItems.map((item) => (
              <WorkflowLibraryNode
                key={`${item.title}-${item.detail}`}
                title={item.title}
                detail={item.detail}
                icon={item.icon}
                status={item.status}
                kind={item.kind}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(112px,1fr))] gap-3 p-3">
            {assets.slice(0, 10).map((asset) => (
              <WorkflowAssetTile key={asset.id} asset={asset} />
            ))}
          </div>
        )}
      </ScrollArea>
      {tab === "nodes" && (
        <div className="border-t p-3">
          <Button variant="outline" className="w-full">
            <ArrowLeft />
            恢复默认流程
          </Button>
        </div>
      )}
    </aside>
  );
}

function WorkflowLibraryNode({
  title,
  detail,
  icon: Icon,
  status,
  kind,
}: {
  title: string;
  detail: string;
  icon: ElementType;
  status: string;
  kind: WorkflowNodeKind;
}) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("application/x-workflow-node", kind);
        event.dataTransfer.effectAllowed = "copy";
      }}
      className={cn(
        "hover:bg-muted/70 bg-background focus-visible:ring-ring/40 grid w-full grid-cols-[2rem_minmax(0,1fr)] items-center gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none xl:grid-cols-[2rem_minmax(0,1fr)_auto]",
      )}
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md border",
          workflowNodeIconClassName,
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="text-muted-foreground truncate text-xs">{detail}</p>
      </div>
      <Badge
        variant="outline"
        className={cn(
          "col-start-2 mt-1 w-fit max-w-24 shrink-0 truncate xl:col-start-auto xl:mt-0",
          workflowNodeBadgeClassName,
        )}
      >
        {status}
      </Badge>
    </button>
  );
}

function WorkflowAssetTile({ asset }: { asset: Asset }) {
  const Icon = assetIconByType(asset.type);
  return (
    <button
      type="button"
      className="hover:bg-muted/70 bg-background min-w-0 rounded-lg border p-2 text-left transition-colors"
    >
      <div className="bg-muted flex aspect-video items-center justify-center rounded-md border">
        <Icon className="text-muted-foreground size-6" />
      </div>
      <p className="mt-2 truncate text-xs font-medium">{asset.name}</p>
      <p className="text-muted-foreground truncate text-xs">{asset.type}</p>
    </button>
  );
}

function CanvasAssetNode({
  node,
  onRemove,
  className,
  style,
}: {
  node: WorkflowCanvasNode;
  onRemove: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Card
      className={cn(
        "w-[300px] overflow-visible rounded-lg py-4 shadow-md",
        className,
      )}
      style={style}
    >
      <CardContent className="space-y-3 px-4">
        <CanvasNodeHeader node={node} onRemove={onRemove} />
        <div className="aspect-video overflow-hidden rounded-md border">
          <img
            src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=80"
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
        <LabelledField label="命名槽" value="女生1" />
        <LabelledField label="绑定文件" value="不绑定文件（清除）" />
        <Button variant="outline" size="sm" className="w-full">
          <Plus />
          选择文件上传
        </Button>
      </CardContent>
    </Card>
  );
}

function CanvasVideoNode({
  node,
  onRemove,
  className,
  style,
}: {
  node: WorkflowCanvasNode;
  onRemove: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Card
      className={cn(
        "w-[360px] overflow-visible rounded-lg py-4 shadow-md",
        className,
      )}
      style={style}
    >
      <CardContent className="space-y-3 px-4">
        <CanvasNodeHeader node={node} onRemove={onRemove} />
        <CanvasNodeField label="生成服务模型">
          <Select defaultValue="video-seedance-2-text">
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="video-seedance-2-text">
                video-seedance-2-text
              </SelectItem>
              <SelectItem value="video-seedance-2-image">
                video-seedance-2-image
              </SelectItem>
            </SelectContent>
          </Select>
        </CanvasNodeField>
        <CanvasNodeField label="Prompt" required>
          <Textarea
            value="<<<女生1>>> is the wife (identity reference - keep her face, hair, skin tone, outfit exactly). Style & Mood: real handheld UGC iPhone aesthetic."
            readOnly
            className="min-h-28 resize-none font-mono text-xs leading-5"
          />
        </CanvasNodeField>
        <CanvasNodeField
          label="Reference Images"
          hint="Reference image URLs to guide visual style, characters, or scene composition."
        >
          <CanvasReferenceUpload />
          <Input readOnly placeholder="Or enter URL..." />
          <div className="size-20 overflow-hidden rounded-md border">
            <img
              src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80"
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        </CanvasNodeField>
        <CanvasNodeField
          label="Reference Videos"
          hint="Reference video URLs. Total length must not exceed 15 seconds."
        >
          <CanvasReferenceUpload />
          <Input readOnly placeholder="Or enter URL..." />
        </CanvasNodeField>
        <CanvasNodeField
          label="Reference Audios"
          hint="Reference audio URLs. Total length must not exceed 15 seconds."
        >
          <CanvasReferenceUpload />
          <Input readOnly placeholder="Or enter URL..." />
        </CanvasNodeField>
        <CanvasNodeField label="Aspect Ratio">
          <Select defaultValue="3:4">
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="16:9">16:9</SelectItem>
              <SelectItem value="9:16">9:16</SelectItem>
              <SelectItem value="3:4">3:4</SelectItem>
              <SelectItem value="1:1">1:1</SelectItem>
            </SelectContent>
          </Select>
        </CanvasNodeField>
        <CanvasNodeField label="Resolution">
          <Select defaultValue="720p">
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="720p">720p</SelectItem>
              <SelectItem value="1080p">1080p</SelectItem>
            </SelectContent>
          </Select>
        </CanvasNodeField>
        <CanvasNodeField
          label="Duration"
          meta="4 - 15"
          hint="The duration of the generated video in seconds."
        >
          <div className="grid grid-cols-[minmax(0,1fr)_72px] items-center gap-3">
            <Slider defaultValue={[14]} min={4} max={15} step={1} />
            <Input value="14" readOnly className="h-9 text-sm" />
          </div>
        </CanvasNodeField>
        <CanvasNodeField
          label="Enable Web Search"
          hint="Enable web search for real-time information."
        >
          <CanvasSwitchRow checked={false} label="Disabled" />
        </CanvasNodeField>
        <CanvasNodeField
          label="Generate Audio"
          hint="Whether to generate native audio synchronized with the output video."
        >
          <CanvasSwitchRow checked label="Enabled" />
        </CanvasNodeField>
        <div className="text-muted-foreground flex items-center gap-2 border-t pt-2 text-xs font-medium">
          <ArrowLeft className="size-3.5 -rotate-180" />
          Results
        </div>
      </CardContent>
    </Card>
  );
}

function CanvasStitchNode({
  node,
  onRemove,
  className,
  style,
}: {
  node: WorkflowCanvasNode;
  onRemove: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  const segments = ["第 1 段", "第 2 段", "第 3 段", "第 4 段"];
  return (
    <Card
      className={cn(
        "w-[300px] overflow-visible rounded-lg py-4 shadow-md",
        className,
      )}
      style={style}
    >
      <CardContent className="space-y-3 px-4">
        <CanvasNodeHeader node={node} onRemove={onRemove} />
        <p className="text-muted-foreground text-xs">按段拼接</p>
        {segments.map((segment) => (
          <CanvasNodeField key={segment} label={segment} required>
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon-xs">
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon-xs">
                <ArrowLeft className="-rotate-90" />
              </Button>
              <Button variant="ghost" size="icon-xs">
                <X />
              </Button>
            </div>
          </CanvasNodeField>
        ))}
        <Button variant="outline" size="sm" className="w-full">
          <Plus />
          添加段
        </Button>
        <LabelledField label="成片文件名" value={node.filename ?? "cut.mp4"} />
      </CardContent>
    </Card>
  );
}

function CanvasAgentNode({
  node,
  onRemove,
  className,
  style,
}: {
  node: WorkflowCanvasNode;
  onRemove: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Card
      className={cn(
        "w-[300px] overflow-visible rounded-lg py-4 shadow-md",
        className,
      )}
      style={style}
    >
      <CardContent className="space-y-3 px-4">
        <CanvasNodeHeader node={node} onRemove={onRemove} />
        <CanvasNodeField label="Prompt">
          <Textarea
            readOnly
            value="Use the current workflow context and write a structured prompt for the next production step."
            className="min-h-24 resize-none text-xs leading-5"
          />
        </CanvasNodeField>
        <CanvasNodeField label="Output">
          <div className="bg-background rounded-md border px-3 py-2 text-xs">
            {node.meta} result
          </div>
        </CanvasNodeField>
      </CardContent>
    </Card>
  );
}

function CanvasNodeHeader({
  node,
  onRemove,
}: {
  node: WorkflowCanvasNode;
  onRemove: () => void;
}) {
  return (
    <div className="relative flex items-start justify-between gap-3 pr-10">
      <div className="absolute -top-1 -right-[22px] flex items-center gap-1 text-xs font-medium text-blue-600">
        <span>output</span>
        <span className="bg-background size-3 rounded-full border-2 border-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.12)]" />
      </div>
      <div className="min-w-0">
        <Badge
          variant="outline"
          className={cn(
            "mb-1 rounded-sm px-1 py-0 text-xs",
            workflowNodeBadgeClassName,
          )}
        >
          {node.label}
        </Badge>
        <p className="truncate text-sm font-semibold">{node.title}</p>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-xs" onClick={onRemove}>
          <X />
        </Button>
        <span className="text-muted-foreground text-xs">{node.meta}</span>
      </div>
    </div>
  );
}

function CanvasNodeField({
  label,
  meta,
  hint,
  required = false,
  children,
}: {
  label: string;
  meta?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative border-t pt-3 first:border-t-0 first:pt-0">
      <span
        className={cn(
          "bg-background absolute top-4 -left-[23px] size-3 rounded-full border-2",
          workflowNodePortClassName,
        )}
      />
      <div className="mb-2 flex items-baseline gap-2">
        <p className="text-sm font-semibold">
          {label} {required && <span className="text-destructive">*</span>}
        </p>
        {meta && <span className="text-muted-foreground text-xs">{meta}</span>}
      </div>
      <div className="space-y-2">{children}</div>
      {hint && <p className="text-muted-foreground mt-2 text-xs">{hint}</p>}
    </div>
  );
}

function CanvasReferenceUpload() {
  return (
    <Button
      type="button"
      variant="outline"
      className="text-muted-foreground w-full justify-center border-dashed"
    >
      <UploadCloud />
      Click to upload
    </Button>
  );
}

function CanvasSwitchRow({
  checked,
  label,
}: {
  checked: boolean;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Switch checked={checked} size="default" />
      <span className="text-muted-foreground text-sm font-medium">{label}</span>
    </div>
  );
}

function LabelledField({ label, value }: { label: string; value: string }) {
  return (
    <CanvasNodeField label={label}>
      <div className="bg-background rounded-md border px-3 py-2 text-xs">
        {value}
      </div>
    </CanvasNodeField>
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

function CopilotSkillTurn({ skill }: { skill: SkillOption }) {
  return (
    <CopilotUserTurn>
      <SkillChip skill={skill} />
    </CopilotUserTurn>
  );
}

function CopilotPanel({ onCollapse }: { onCollapse: () => void }) {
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
        <TooltipIconButton
          tooltip="Collapse Copilot"
          type="button"
          variant="ghost"
          size="icon-sm"
          className="rounded-md"
          onClick={onCollapse}
        >
          <PanelRightClose />
        </TooltipIconButton>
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

function ToolbarMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/35 flex h-9 min-w-28 items-center gap-2 rounded-md border px-3">
      <span className="text-muted-foreground truncate text-xs">{label}</span>
      <span className="text-sm font-semibold tabular-nums">{value}</span>
    </div>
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
