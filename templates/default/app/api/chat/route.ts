import {
  createUIMessageStream,
  JsonToSseTransformStream,
  type UIMessage,
  type UIMessageStreamWriter,
} from "ai";

export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    messages,
    skill = "Audience Research",
    workflow = "UGC Video Generation",
  }: {
    messages: UIMessage[];
    skill?: string;
    workflow?: string;
  } = await req.json();

  const uiStream = createUIMessageStream({
    execute: async ({ writer }) => {
      await streamMockAgentResponse(writer, messages, skill, workflow);
    },
  });

  return new Response(
    uiStream
      .pipeThrough(new JsonToSseTransformStream())
      .pipeThrough(new TextEncoderStream()),
    {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    },
  );
}

async function streamMockAgentResponse(
  writer: UIMessageStreamWriter,
  messages: UIMessage[],
  skill: string,
  workflow: string,
) {
  const lastUserText =
    messages
      .filter((message) => message.role === "user")
      .at(-1)
      ?.parts.flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join(" ")
      .trim() || "Design an AI agent workspace";

  const messageId = `mock-message-${crypto.randomUUID()}`;
  const reasoningId = `mock-reasoning-${crypto.randomUUID()}`;
  const textId = `mock-text-${crypto.randomUUID()}`;
  const searchCallId = `mock-search-${crypto.randomUUID()}`;
  const composeCallId = `mock-compose-${crypto.randomUUID()}`;
  const documentCallId = `mock-document-${crypto.randomUUID()}`;
  const sources = [
    {
      id: "local-thread",
      title: "assistant-ui Thread component",
      filename: "packages/ui/src/components/assistant-ui/thread.tsx",
    },
    {
      id: "local-sources",
      title: "assistant-ui Sources component",
      filename: "packages/ui/src/components/assistant-ui/sources.tsx",
    },
    {
      id: "local-template",
      title: "Starter workspace data",
      filename: "templates/default/app/workspace-data.ts",
    },
  ];

  writer.write({ type: "start", messageId });
  writer.write({ type: "start-step" });

  writer.write({ type: "reasoning-start", id: reasoningId });
  await streamTextDelta(
    writer,
    reasoningId,
    [
      "先读取当前请求和本地组件能力。",
      "再用本地 source parts 标出使用到的组件来源。",
      "最后通过本地工具调用生成一个 Markdown 产物卡片。",
    ].join(" "),
    "reasoning-delta",
  );
  writer.write({ type: "reasoning-end", id: reasoningId });

  writer.write({
    type: "tool-input-available",
    toolCallId: searchCallId,
    toolName: "search_local_sources",
    input: {
      query: lastUserText,
      skill,
      scope: ["templates/default", "packages/ui/src/components"],
    },
  });
  await sleep(650);
  writer.write({
    type: "tool-output-available",
    toolCallId: searchCallId,
    output: {
      matches: ["Thread", "Reasoning", "ToolFallback", "Sources", "File"],
    },
  });
  for (const source of sources) {
    writer.write({
      type: "source-document",
      sourceId: `${source.id}-${crypto.randomUUID()}`,
      title: source.title,
      mediaType: "text/plain",
      filename: source.filename,
    });
  }

  writer.write({
    type: "tool-input-available",
    toolCallId: composeCallId,
    toolName: "plan_local_agent_response",
    input: {
      workflow,
      output: "markdown artifact",
    },
  });
  await sleep(800);
  writer.write({
    type: "tool-output-available",
    toolCallId: composeCallId,
    output: {
      status: "complete",
      steps: ["确认组件来源", "生成回答结构", "准备产物卡片"],
    },
  });

  writer.write({ type: "text-start", id: textId });
  await streamTextDelta(
    writer,
    textId,
    [
      `\n\n已根据你的问题整理成本地 agent 产物。`,
      `本次使用 **${skill}** 的上下文，并走 **${workflow}** 的本地 mock 流程。`,
      `聊天里的思考、source、工具调用、等待态和文字输出都通过 assistant-ui 的 Thread 渲染路径流式展示。`,
      `下面会生成一个 Markdown 文档卡片，点击后在右侧打开正文。`,
    ].join("\n\n"),
    "text-delta",
  );
  writer.write({ type: "text-end", id: textId });

  writer.write({
    type: "tool-input-available",
    toolCallId: documentCallId,
    toolName: "create_document_artifact",
    input: {
      documentId: "doc-angle",
      title: "Dymesty Product Angle Report.md",
    },
  });
  await sleep(500);
  writer.write({
    type: "tool-output-available",
    toolCallId: documentCallId,
    output: {
      documentId: "doc-angle",
      status: "ready",
    },
  });

  writer.write({ type: "finish-step" });
  writer.write({ type: "finish" });
}

async function streamTextDelta(
  writer: UIMessageStreamWriter,
  id: string,
  text: string,
  type: "reasoning-delta" | "text-delta",
) {
  for (const chunk of text.match(/\S+\s*|\s+/g) ?? [text]) {
    writer.write({ type, id, delta: chunk });
    await sleep(type === "reasoning-delta" ? 24 : 18);
  }
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
