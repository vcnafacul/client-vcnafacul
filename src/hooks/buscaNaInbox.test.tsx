import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useChatStore } from "@/store/chatStore";

const conversas = vi.hoisted(() => [
  { id: "a", userName: "Maria", userEmail: "maria.a@x.com", lastMessageText: "oi" },
  { id: "b", userName: "Maria", userEmail: "maria.b@x.com", lastMessageText: "oi" },
  { id: "antiga", userName: "Maria", lastMessageText: "oi" },
]);
const ouvir = vi.hoisted(() => (cb: (c: unknown[]) => void) => {
  cb(conversas);
  return () => {};
});
vi.mock("@/services/firebase/conversations", () => ({
  listenSupportInbox: ouvir,
  listenArchivedInbox: ouvir,
}));
vi.mock("@/services/chat/markRead", () => ({ markRead: vi.fn() }));

import { useArchivedInboxState } from "./useArchivedInboxState";
import { useSupportInboxState } from "./useSupportInboxState";

describe("busca nas inboxes: nome ou e-mail (073/07b)", () => {
  beforeEach(() => useChatStore.setState({ firebaseAuthed: true }));

  it.each([
    ["abertas", () => useSupportInboxState(null)],
    ["arquivadas", () => useArchivedInboxState(null, true)],
  ])("%s", (_, hook) => {
    const { result } = renderHook(hook);
    expect(result.current.sorted).toHaveLength(3);
    act(() => result.current.setSearch("maria.b@"));
    expect(result.current.sorted.map((c) => c.id)).toEqual(["b"]);
  });
});
