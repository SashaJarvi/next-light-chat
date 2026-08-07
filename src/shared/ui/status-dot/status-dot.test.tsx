import { render, screen } from "@testing-library/react";
import { StatusDot } from "./status-dot";

describe("StatusDot", () => {
  it("renders the label", () => {
    render(<StatusDot tone="success" label="Online" />);
    expect(screen.getByText("Online")).toBeInTheDocument();
  });

  it("renders a pulsing ring when pulse is true", () => {
    const { container } = render(<StatusDot tone="warning" label="Connecting" pulse />);
    expect(container.querySelector(".animate-ping")).toBeInTheDocument();
  });

  it("omits the pulsing ring by default", () => {
    const { container } = render(<StatusDot tone="danger" label="Offline" />);
    expect(container.querySelector(".animate-ping")).not.toBeInTheDocument();
  });
});
