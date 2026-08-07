import { render, screen } from "@testing-library/react";
import { ConnectionBadge } from "./connection-badge";
import type { ConnectionStatus } from "@/shared/lib/ws";

describe("ConnectionBadge", () => {
  it.each<[ConnectionStatus, string]>([
    ["connecting", "Connecting…"],
    ["open", "Online"],
    ["closed", "No network"],
  ])("renders the label for status %s", (status, label) => {
    render(<ConnectionBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
