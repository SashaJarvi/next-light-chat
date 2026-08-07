import { render, screen } from "@testing-library/react";
import { MeetingCard } from "./meeting-card";
import type { Meeting } from "../model/types";

const meeting: Meeting = {
  id: "1",
  title: "Design review: chat widget",
  date: "2026-08-07T14:00:00.000Z",
  status: "in-progress",
};

describe("MeetingCard", () => {
  it("renders the meeting title, formatted date, and status", () => {
    render(<MeetingCard meeting={meeting} />);

    expect(screen.getByText(meeting.title)).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();

    const time = screen.getByText(meeting.title).closest("li")?.querySelector("time");
    expect(time).toHaveAttribute("dateTime", meeting.date);
  });
});
