import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GraphicsBoundary from "./GraphicsBoundary";

afterEach(() => vi.restoreAllMocks());

describe("GraphicsBoundary", () => {
  it("renders the world when graphics are available", () => {
    render(<GraphicsBoundary><div>World ready</div></GraphicsBoundary>);
    expect(screen.getByText("World ready")).toBeTruthy();
  });

  it("explains WebGL errors and retries rendering", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let available = false;
    function World() {
      if (!available) throw new Error("THREE.WebGLRenderer: Error creating WebGL context.");
      return <div>World ready</div>;
    }

    render(<GraphicsBoundary><World /></GraphicsBoundary>);
    expect(screen.getByRole("alert").textContent).toContain("WebGL 2");
    available = true;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("World ready")).toBeTruthy();
  });
});
