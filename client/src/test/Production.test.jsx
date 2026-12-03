import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorBoundary from "../components/ErrorBoundary";
import { takeHeroPrefetch } from "../prefetch";

const loadConfig = async (vars) => {
  vi.resetModules();
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v);
  return (await import("../config")).config;
};

afterEach(() => vi.unstubAllEnvs());

describe("config", () => {
  it("accepts an absolute URL or a path and trims the trailing slash", async () => {
    expect(
      (await loadConfig({ VITE_API_URL: "https://api.x.dev/api/" })).apiUrl
    ).toBe("https://api.x.dev/api");
    const same = await loadConfig({ VITE_API_URL: "/api" });
    expect(same.apiUrl).toBe("/api");
    expect(same.errors).toEqual([]);
  });

  it("reports an invalid API URL and a half-filled Firebase config", async () => {
    const bad = await loadConfig({
      VITE_API_URL: "not a url",
      VITE_FIREBASE_API_KEY: "k",
    });
    expect(bad.errors).toHaveLength(2);
  });
});

describe("ErrorBoundary", () => {
  it("shows a recovery screen instead of a blank page", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Boom = () => {
      throw new Error("boom");
    };
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
  });
});

describe("hero prefetch", () => {
  it("hands over the early request once", async () => {
    window.__kinoraHero = Promise.resolve([{ _id: "1" }]);
    expect(await takeHeroPrefetch()).toEqual([{ _id: "1" }]);
    expect(await takeHeroPrefetch()).toBeNull();
  });
});
