import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../api";
import ReactionButtons from "../components/watch/ReactionButtons";
import SubscribeButton from "../components/watch/SubscribeButton";

vi.mock("../api", () => ({
  default: {
    put: vi.fn(),
    delete: vi.fn(),
    get: vi.fn(() => Promise.resolve({ data: { saved: false } })),
  },
}));
vi.mock("../context/ToastContext", () => ({
  useToast: () => ({ notify: vi.fn() }),
}));

let user;
const setSubscribed = vi.fn();
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user, setSubscribed }),
}));

const renderIn = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  user = { _id: "me", subscribedUsers: [] };
});

describe("like", () => {
  const video = { _id: "v1", title: "T", likes: [], dislikes: [] };

  it("toggles on at once, then off again via unreact", async () => {
    api.put
      .mockResolvedValueOnce({ data: { likes: ["me"], dislikes: [] } })
      .mockResolvedValueOnce({ data: { likes: [], dislikes: [] } });
    renderIn(<ReactionButtons video={video} />);
    const like = screen.getByRole("button", { name: /^Like/ });
    expect(like).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(like);
    expect(like).toHaveAttribute("aria-pressed", "true");
    expect(api.put).toHaveBeenLastCalledWith("/users/like/v1");

    await userEvent.click(like);
    await waitFor(() => expect(like).toHaveAttribute("aria-pressed", "false"));
    expect(api.put).toHaveBeenLastCalledWith("/users/unreact/v1");
  });

  it("rolls back when the request fails", async () => {
    api.put.mockRejectedValueOnce(new Error("network"));
    renderIn(<ReactionButtons video={video} />);
    const like = screen.getByRole("button", { name: /^Like/ });
    await userEvent.click(like);
    await waitFor(() => expect(like).toHaveAttribute("aria-pressed", "false"));
  });
});

describe("subscribe", () => {
  it("flips optimistically and calls sub / unsub", async () => {
    api.put.mockResolvedValue({ data: {} });
    const channel = { _id: "c1", subscribers: 10 };
    const { rerender } = renderIn(<SubscribeButton channel={channel} />);

    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(api.put).toHaveBeenLastCalledWith("/users/sub/c1");
    expect(setSubscribed).toHaveBeenLastCalledWith("c1", true);

    user = { ...user, subscribedUsers: ["c1"] };
    rerender(
      <MemoryRouter>
        <SubscribeButton channel={channel} />
      </MemoryRouter>
    );
    const button = screen.getByRole("button", { name: "Subscribed" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(button);
    expect(api.put).toHaveBeenLastCalledWith("/users/unsub/c1");
  });
});

describe("save", () => {
  it("saves at once, then removes, and rolls back on failure", async () => {
    api.put.mockResolvedValueOnce({ data: { saved: true } });
    api.delete.mockRejectedValueOnce(new Error("network"));
    renderIn(
      <ReactionButtons video={{ _id: "v9", likes: [], dislikes: [] }} />
    );

    const save = screen.getByRole("button", { name: "Save" });
    await userEvent.click(save);
    expect(api.put).toHaveBeenLastCalledWith("/library/v9");
    const saved = await screen.findByRole("button", { name: "Saved" });
    expect(saved).toHaveAttribute("aria-pressed", "true");

    // Unsave fails: the button goes back to Saved.
    await userEvent.click(saved);
    expect(api.delete).toHaveBeenLastCalledWith("/library/v9");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Saved" })).toBeInTheDocument()
    );
  });
});
