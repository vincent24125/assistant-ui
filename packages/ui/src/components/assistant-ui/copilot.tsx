"use client";

import { type ComponentProps } from "react";

import { cn } from "@/lib/utils";

function CopilotAssistantTurn({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="aui_assistant-message-root"
      data-role="assistant"
      className={cn(
        "fade-in slide-in-from-bottom-1 animate-in relative duration-150",
        className,
      )}
      {...props}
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

function CopilotUserTurn({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="aui_user-message-root"
      data-role="user"
      className={cn(
        "fade-in slide-in-from-bottom-1 animate-in grid auto-rows-auto grid-cols-[minmax(40px,1fr)_auto] content-start gap-y-2 px-2 duration-150 [&:where(>*)]:col-start-2",
        className,
      )}
      {...props}
    >
      <div className="aui-user-message-content-wrapper relative col-start-2 min-w-0">
        <div className="aui-user-message-content bg-muted text-foreground rounded-xl px-3 py-2">
          {children}
        </div>
      </div>
    </div>
  );
}

function CopilotComposerRoot({
  className,
  children,
  compact = false,
  ...props
}: ComponentProps<"form"> & { compact?: boolean }) {
  return (
    <form
      data-slot="aui-copilot-composer-root"
      className={cn("relative flex min-w-0 flex-col gap-2", className)}
      {...props}
    >
      {children}
    </form>
  );
}

function CopilotComposerShell({
  className,
  children,
  compact = false,
  ...props
}: ComponentProps<"div"> & { compact?: boolean }) {
  return (
    <div
      data-slot="aui_composer-shell"
      className={cn(
        "bg-background border-border/60 focus-within:border-border flex min-w-0 flex-col gap-2 rounded-3xl border p-2 shadow-[0_4px_16px_-8px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] transition-[border-color,box-shadow] focus-within:shadow-[0_6px_24px_-8px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.05)]",
        compact && "rounded-xl",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function CopilotComposerAttachmentSlot({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div className={cn("flex px-1 pt-1", className)} {...props}>
      {children}
    </div>
  );
}

function CopilotComposerInputSlot({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div className={cn("min-w-0", className)} {...props}>
      {children}
    </div>
  );
}

function CopilotComposerAction({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "aui-composer-action-wrapper relative flex items-center justify-between",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

const CopilotComposer = {
  Root: CopilotComposerRoot,
  Shell: CopilotComposerShell,
  AttachmentSlot: CopilotComposerAttachmentSlot,
  InputSlot: CopilotComposerInputSlot,
  Action: CopilotComposerAction,
};

export { CopilotAssistantTurn, CopilotComposer, CopilotUserTurn };
