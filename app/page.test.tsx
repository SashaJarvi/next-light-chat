import { redirect } from "next/navigation";
import Home from "./page";

jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
}));

describe("Home", () => {
  it("redirects to /chat", () => {
    Home();
    expect(redirect).toHaveBeenCalledWith("/chat");
  });
});
