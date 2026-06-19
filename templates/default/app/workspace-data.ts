export type SectionId = "agent" | "workflow" | "assets" | "history";

export type DocumentType = "markdown" | "spreadsheet" | "checklist";

export type WorkspaceDocument = {
  id: string;
  title: string;
  type: DocumentType;
  summary: string;
  createdAt: string;
  content: string;
  table?: string[][];
};

export type WorkflowStep = {
  id: string;
  title: string;
  owner: string;
  status: "Ready" | "Running" | "Review" | "Done";
};

export type Workflow = {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  lastEdited: string;
  status: "Draft" | "Ready" | "Running" | "Archived";
  owner: string;
  preview: {
    imageUrl: string;
    background: string;
  };
};

export type AssetCategory =
  | "All"
  | "Images"
  | "Videos"
  | "Audios"
  | "Documents";

export type Asset = {
  id: string;
  name: string;
  type: "Image" | "Video" | "Audio" | "Document";
  modified: string;
  size: string;
  description: string;
};

export type HistoryItem = {
  id: string;
  title: string;
  skill: string;
  workflow: string;
  updatedAt: string;
  preview: string;
  messages: {
    role: "user" | "agent";
    content: string;
    documents?: string[];
  }[];
};

export const sections: { id: SectionId; label: string }[] = [
  { id: "agent", label: "Agent" },
  { id: "workflow", label: "Workflow" },
  { id: "assets", label: "Assets" },
];

export const recentTasks = [
  "Dymesty Meeting Test",
  "AI UGC Replication",
  "Viral Replication Workflow",
  "Spanish Family Dinner",
  "Car Translation Clips",
  "Video Generation Archive",
];

export const skills = [
  "Audience Research",
  "Hook Generation",
  "Script Writing",
  "Video Prompting",
  "Asset Review",
  "Report Generation",
];

export const workflowNames = [
  "UGC Video Generation",
  "Ad Creative Testing",
  "Competitor Replication",
  "Product Research",
  "Campaign Launch",
];

export const documents: WorkspaceDocument[] = [
  {
    id: "doc-angle",
    title: "Dymesty Product Angle Report.md",
    type: "markdown",
    summary:
      "Audience angles, pain points, objections, and three ad narratives for the Dymesty campaign.",
    createdAt: "2 min ago",
    content: [
      "# Dymesty Product Angle Report",
      "## Primary audience",
      "Busy parents who want a practical dinner routine without overproducing the scene.",
      "## Winning angles",
      "- Family credibility over polished influencer language.",
      "- One-shot proof that the product solves a real evening bottleneck.",
      "- Soft humor in the first five seconds, then a clear product reveal.",
      "## Recommended next step",
      "Generate three UGC scripts and one testing matrix for Meta creative review.",
    ].join("\n\n"),
  },
  {
    id: "doc-matrix",
    title: "Meta Ad Creative Testing Matrix.xlsx",
    type: "spreadsheet",
    summary:
      "A compact testing matrix covering hooks, audience segments, CTA variants, and asset needs.",
    createdAt: "4 min ago",
    content: "Spreadsheet preview",
    table: [
      ["Hook", "Audience", "Format", "CTA", "Status"],
      ["Dinner reset", "Parents", "UGC Reel", "Shop now", "Ready"],
      ["Before/after", "Busy couples", "Carousel", "Compare", "Draft"],
      ["Proof stack", "Retargeting", "Static", "Learn more", "Review"],
    ],
  },
  {
    id: "doc-script",
    title: "Spanish Family Dinner UGC Script.md",
    type: "markdown",
    summary:
      "A short-form script with hook, shot list, voiceover, and subtitle beats.",
    createdAt: "6 min ago",
    content: [
      "# Spanish Family Dinner UGC Script",
      '**Hook:** "I thought dinner was going to be chaos again."',
      "**Beat 1:** Wide kitchen shot, natural family movement.",
      "**Beat 2:** Product enters frame as a practical helper, not a hero prop.",
      "**Beat 3:** Parent reacts to the saved time.",
      '**CTA:** "Try it for your next weeknight dinner."',
    ].join("\n\n"),
  },
  {
    id: "doc-summary",
    title: "Workflow Execution Summary.md",
    type: "markdown",
    summary:
      "Run summary with completed steps, pending reviews, and recommended follow-up work.",
    createdAt: "8 min ago",
    content: [
      "# Workflow Execution Summary",
      "- Researched audience language.",
      "- Drafted three creative angles.",
      "- Generated a script package and review checklist.",
      "- Pending: select final asset direction.",
    ].join("\n"),
  },
  {
    id: "doc-checklist",
    title: "Asset Review Checklist.md",
    type: "checklist",
    summary:
      "Quality-control checklist for video, audio, subtitles, product visibility, and compliance.",
    createdAt: "10 min ago",
    content: [
      "# Asset Review Checklist",
      "- [ ] Product is visible in the first 4 seconds.",
      "- [ ] Captions do not cover hands or product labels.",
      "- [ ] Audio is clear at mobile speaker volume.",
      "- [ ] CTA matches the campaign objective.",
    ].join("\n"),
  },
];

export const workflows: Workflow[] = [
  {
    id: "wf-ad-testing",
    name: "Ad Creative Testing",
    description: "Create hook variants, matrix tests, and review-ready ads.",
    lastEdited: "Today 14:20",
    status: "Ready",
    owner: "Owner",
    preview: {
      imageUrl:
        "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1200&q=80",
      background: "bg-[#304560]",
    },
    steps: [
      {
        id: "s1",
        title: "Collect winning references",
        owner: "Research",
        status: "Done",
      },
      {
        id: "s2",
        title: "Write hook variants",
        owner: "Agent",
        status: "Ready",
      },
      {
        id: "s3",
        title: "Build testing matrix",
        owner: "Agent",
        status: "Review",
      },
      {
        id: "s4",
        title: "Export creative brief",
        owner: "Ops",
        status: "Ready",
      },
    ],
  },
  {
    id: "wf-ugc",
    name: "UGC Video Generation",
    description: "Move from product angle to UGC scripts and video prompts.",
    lastEdited: "Yesterday",
    status: "Running",
    owner: "Owner",
    preview: {
      imageUrl:
        "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80",
      background: "bg-[#c9c3c2]",
    },
    steps: [
      {
        id: "s1",
        title: "Audience angle report",
        owner: "Agent",
        status: "Done",
      },
      { id: "s2", title: "Script package", owner: "Writer", status: "Running" },
      { id: "s3", title: "Shot prompts", owner: "Video", status: "Ready" },
    ],
  },
  {
    id: "wf-competitor",
    name: "Competitor Replication",
    description: "Decode competitor content into reusable creative patterns.",
    lastEdited: "Jun 14",
    status: "Draft",
    owner: "Owner",
    preview: {
      imageUrl:
        "https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=1200&q=80",
      background: "bg-[#443f2c]",
    },
    steps: [
      {
        id: "s1",
        title: "Collect competitor assets",
        owner: "Research",
        status: "Ready",
      },
      {
        id: "s2",
        title: "Extract narrative pattern",
        owner: "Agent",
        status: "Ready",
      },
      {
        id: "s3",
        title: "Create do-not-copy notes",
        owner: "Legal",
        status: "Ready",
      },
    ],
  },
  {
    id: "wf-assets",
    name: "Asset Review Pipeline",
    description: "Review generated media before handoff.",
    lastEdited: "Jun 12",
    status: "Ready",
    owner: "Owner",
    preview: {
      imageUrl:
        "https://images.unsplash.com/photo-1516387938699-a93567ec168e?auto=format&fit=crop&w=1200&q=80",
      background: "bg-[#8f2f2d]",
    },
    steps: [
      {
        id: "s1",
        title: "Check resolution and framing",
        owner: "QA",
        status: "Done",
      },
      {
        id: "s2",
        title: "Review audio and captions",
        owner: "QA",
        status: "Review",
      },
      {
        id: "s3",
        title: "Approve export package",
        owner: "Lead",
        status: "Ready",
      },
    ],
  },
  {
    id: "wf-launch",
    name: "Campaign Launch Checklist",
    description: "Prepare final copy, files, owners, and launch notes.",
    lastEdited: "Jun 10",
    status: "Archived",
    owner: "Owner",
    preview: {
      imageUrl:
        "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1200&q=80",
      background: "bg-[#d7d5cf]",
    },
    steps: [
      {
        id: "s1",
        title: "Finalize campaign assets",
        owner: "Ops",
        status: "Done",
      },
      {
        id: "s2",
        title: "Confirm budget split",
        owner: "Media",
        status: "Done",
      },
      {
        id: "s3",
        title: "Publish launch notes",
        owner: "Lead",
        status: "Done",
      },
    ],
  },
];

export const assetCategories: AssetCategory[] = [
  "All",
  "Images",
  "Videos",
  "Audios",
  "Documents",
];

export const assets: Asset[] = [
  {
    id: "asset-imagen",
    name: "imagen_2_0",
    type: "Image",
    modified: "Today 11:46",
    size: "24 images",
    description: "Generated product and lifestyle stills for campaign use.",
  },
  {
    id: "asset-clip-1",
    name: "clip_1.mp4",
    type: "Video",
    modified: "Today 10:02",
    size: "42 MB",
    description: "Opening kitchen hook with product reveal.",
  },
  {
    id: "asset-clip-2",
    name: "clip_2.mp4",
    type: "Video",
    modified: "Today 10:06",
    size: "39 MB",
    description: "Family reaction shot with subtitle-safe framing.",
  },
  {
    id: "asset-clip-3",
    name: "clip_3.mp4",
    type: "Video",
    modified: "Today 10:11",
    size: "44 MB",
    description: "Close-up product handling sequence.",
  },
  {
    id: "asset-clip-4",
    name: "clip_4.mp4",
    type: "Video",
    modified: "Today 10:16",
    size: "37 MB",
    description: "CTA ending plate and family dinner moment.",
  },
  {
    id: "asset-aroll",
    name: "dymesty_spanish_wife_aroll.mp4",
    type: "Video",
    modified: "Yesterday",
    size: "126 MB",
    description: "Primary A-roll take for Spanish family dinner concept.",
  },
  {
    id: "asset-matrix",
    name: "Meta Creative Matrix.xlsx",
    type: "Document",
    modified: "Yesterday",
    size: "128 KB",
    description: "Creative testing matrix with audience and hook variants.",
  },
  {
    id: "asset-script",
    name: "UGC Script Draft.md",
    type: "Document",
    modified: "Jun 14",
    size: "12 KB",
    description: "Draft script package for the UGC generation workflow.",
  },
];

export const historyItems: HistoryItem[] = [
  {
    id: "hist-dymesty",
    title: "Dymesty Meeting Test",
    skill: "Report Generation",
    workflow: "Product Research",
    updatedAt: "Today 14:22",
    preview: "Prepared an angle report, testing matrix, and follow-up script.",
    messages: [
      {
        role: "user",
        content:
          "Summarize the Dymesty meeting and turn it into campaign assets.",
      },
      {
        role: "agent",
        content:
          "I created a product angle report and a Meta testing matrix from the meeting notes.",
        documents: ["doc-angle", "doc-matrix"],
      },
    ],
  },
  {
    id: "hist-ugc",
    title: "AI UGC Replication",
    skill: "Video Prompting",
    workflow: "UGC Video Generation",
    updatedAt: "Yesterday",
    preview: "Converted benchmark references into UGC script and prompt cards.",
    messages: [
      {
        role: "user",
        content: "Use the benchmark clips to create a similar UGC flow.",
      },
      {
        role: "agent",
        content:
          "I preserved the pacing pattern and produced a fresh script with separate shot prompts.",
        documents: ["doc-script", "doc-checklist"],
      },
    ],
  },
  {
    id: "hist-viral",
    title: "Viral Replication Workflow",
    skill: "Hook Generation",
    workflow: "Competitor Replication",
    updatedAt: "Jun 14",
    preview: "Extracted reusable hook structures and do-not-copy constraints.",
    messages: [
      {
        role: "user",
        content: "Decode this viral reference without copying it directly.",
      },
      {
        role: "agent",
        content:
          "I separated the pacing, scene logic, and emotional hook from the specific creative expression.",
        documents: ["doc-summary"],
      },
    ],
  },
];
