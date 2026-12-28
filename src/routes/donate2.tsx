import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/donate2")({
  beforeLoad: ({ location }) => {
    throw redirect({ to: "/betty", search: location.search, hash: location.hash, replace: true });
  },
});
