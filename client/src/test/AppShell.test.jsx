import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppShell from "../components/layout/AppShell";

vi.mock("../api", () => ({
  default: { get: vi.fn(() => Promise.resolve({ data: {} })) },
}));
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: null, status: "ready", signOut: vi.fn() }),
}));

// Minimal matchMedia: understands "(min-width: Npx)".
const setViewport = (width) => {
  window.matchMedia = (query) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0);
    return {
      matches: width >= min,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  };
};

const renderShell = () =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<p>page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

afterEach(() => delete window.matchMedia);

describe("AppShell", () => {
  it("uses the bottom tab bar on a narrow viewport", () => {
    setViewport(390);
    renderShell();
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav).toHaveClass("tabbar");
    expect(screen.getByRole("link", { name: "Upload" })).toBeInTheDocument();
    expect(document.querySelector(".sidebar")).toBeNull();
  });

  it("uses the full sidebar on a wide viewport and no tab bar", () => {
    setViewport(1440);
    renderShell();
    expect(document.querySelector(".sidebar")).toBeInTheDocument();
    expect(document.querySelector(".sidebar--rail")).toBeNull();
    expect(document.querySelector(".tabbar")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Subscriptions" })
    ).toBeInTheDocument();
  });

  it("collapses the sidebar to an icon rail on tablets", () => {
    setViewport(900);
    renderShell();
    expect(document.querySelector(".sidebar--rail")).toBeInTheDocument();
  });
});
