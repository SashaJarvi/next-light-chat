import { render, screen } from "@testing-library/react";
import { MessageStatusIcon } from "./message-status-icon";
import type { MessageStatus } from "../model/types";

describe("MessageStatusIcon", () => {
  it.each<[MessageStatus, string]>([
    ["queued", "Queued"],
    ["sending", "Sending…"],
    ["delivered", "Delivered"],
    ["failed", "Not sent"],
  ])("renders the label for status %s", (status, label) => {
    render(<MessageStatusIcon status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
