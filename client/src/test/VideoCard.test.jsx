import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import VideoCard from "../components/video/VideoCard";

vi.mock("../api", () => ({
  default: {
    get: vi.fn(() =>
      Promise.resolve({
        data: { _id: "u1", name: "Roadframe", subscribers: 5 },
      })
    ),
  },
}));

const video = {
  _id: "v1",
  userId: "u1",
  title: "Night drive through Lahore, unedited",
  imgUrl: "https://example.com/a.jpg",
  views: 912000,
  duration: 521,
  createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
};

describe("VideoCard", () => {
  it("links to the video and shows title, channel, views, age and duration", async () => {
    render(
      <MemoryRouter>
        <VideoCard video={video} />
      </MemoryRouter>
    );
    const link = screen.getByRole("link", {
      name: /Night drive through Lahore/,
    });
    expect(link).toHaveAttribute("href", "/video/v1");
    expect(await screen.findByText("Roadframe")).toBeInTheDocument();
    expect(screen.getByText(/912K views · 5 days ago/)).toBeInTheDocument();
    expect(screen.getByText("8:41")).toBeInTheDocument();
  });
});
