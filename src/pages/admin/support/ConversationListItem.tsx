import { formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { UnreadBadge } from "@/components/chat/UnreadBadge";
import {
  avatarColorFor,
  initialsOf,
} from "@/components/chat/avatarUtils";
import type { ConversationDoc } from "@/services/firebase/conversations";
import { SEM_CURSINHO } from "@/components/support/semCursinho";

interface Props {
  conv: ConversationDoc;
  selected: boolean;
  onClick: () => void;
  /** Inbox do admin: cursinho em linha própria, ou "Sem cursinho vinculado". */
  showCursinho?: boolean;
}

function formatRelative(ts?: { toMillis: () => number }): string | null {
  if (!ts) return null;
  try {
    return formatDistanceToNowStrict(new Date(ts.toMillis()), {
      addSuffix: false,
      locale: ptBR,
    });
  } catch {
    return null;
  }
}

export function ConversationListItem({
  conv,
  selected,
  onClick,
  showCursinho = false,
}: Props) {
  const unread = (conv.unreadCountSupport ?? 0) > 0;
  const initials = initialsOf(conv.userName);
  const avatarBg = avatarColorFor(conv.userId ?? conv.userName);
  const time = formatRelative(conv.lastMessageAt);

  const previewPrefix =
    conv.lastMessageSenderType === "support" ? "Você: " : "";
  const preview = conv.lastMessageText
    ? `${previewPrefix}${conv.lastMessageText}`
    : conv.metadata?.page ?? "";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full text-left p-3 border-b transition-colors relative",
        "hover:bg-primary/5 animate-in fade-in-0 duration-150",
        selected && "bg-primary/5",
        !selected && unread && "bg-warning-muted/40",
      )}
    >
      {selected && (
        <span
          className="absolute left-0 top-0 bottom-0 w-1 bg-cta"
          aria-hidden
        />
      )}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "h-9 w-9 rounded-full flex items-center justify-center text-white text-caption font-semibold shrink-0",
            avatarBg,
          )}
          aria-hidden
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span
                className={cn(
                  "text-body truncate",
                  unread ? "font-bold text-foreground" : "font-medium text-muted-foreground",
                )}
              >
                {conv.userName}
              </span>
              {conv.initiatedBy === "support" && (
                <span
                  className="text-caption uppercase tracking-wide font-semibold px-1.5 py-0.5 rounded-sm bg-primary/10 text-foreground shrink-0"
                  aria-label="Conversa iniciada pelo suporte"
                >
                  iniciada
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {time && (
                <span className="text-caption text-muted-foreground whitespace-nowrap">
                  {time}
                </span>
              )}
              {unread && (
                <span
                  className="h-2 w-2 rounded-full bg-cta animate-pulse"
                  aria-hidden
                />
              )}
              <UnreadBadge count={conv.unreadCountSupport ?? 0} />
            </div>
          </div>
          {conv.userEmail && (
            <span
              className="text-caption block truncate text-muted-foreground"
              title={conv.userEmail}
            >
              {conv.userEmail}
            </span>
          )}
          {showCursinho &&
            (conv.cursinhoName ? (
              <span
                className="text-caption block truncate font-medium text-foreground mt-0.5"
                title={conv.cursinhoName}
              >
                {conv.cursinhoName}
              </span>
            ) : (
              <span className="text-caption block truncate italic text-muted-foreground mt-0.5">
                {SEM_CURSINHO}
              </span>
            ))}
          {showCursinho
            ? conv.originLabel && (
                <span className="text-caption block truncate text-foreground/60 mt-0.5">
                  {conv.originLabel}
                </span>
              )
            : (conv.originLabel || conv.cursinhoName) && (
                <span className="text-caption block truncate text-foreground/60 mt-0.5">
                  {[conv.originLabel, conv.cursinhoName]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
          {preview && (
            <span
              className={cn(
                "text-caption block truncate mt-0.5",
                unread ? "text-muted-foreground" : "text-muted-foreground",
              )}
            >
              {preview}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
