import { render, screen } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { Providers } from "./providers";

function QueryClientProbe() {
  const queryClient = useQueryClient();
  return <span>{queryClient ? "has client" : "no client"}</span>;
}

describe("Providers", () => {
  it("exposes a QueryClient to descendants", () => {
    render(
      <Providers>
        <QueryClientProbe />
      </Providers>,
    );

    expect(screen.getByText("has client")).toBeInTheDocument();
  });
});
