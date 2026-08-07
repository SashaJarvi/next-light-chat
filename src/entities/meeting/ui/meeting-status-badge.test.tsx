import { render, screen } from "@testing-library/react";
import { MeetingStatusBadge } from "./meeting-status-badge";
import { MEETING_STATUSES } from "../model/types";

describe("MeetingStatusBadge", () => {
  it.each(MEETING_STATUSES)("renders a label for status %s", (status) => {
    render(<MeetingStatusBadge status={status} />);
    expect(screen.getByText(/./)).toBeInTheDocument();
  });

  it("renders the expected label text for in-progress", () => {
    render(<MeetingStatusBadge status="in-progress" />);
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });
});
