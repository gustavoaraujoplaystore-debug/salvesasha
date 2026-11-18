import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/nepal")({
  head: () => ({
    meta: [{ title: "Donate — 21 Dias com Deus" }, { name: "robots", content: "noindex" }],
  }),
  loader: () => {
    throw redirect({ to: "/donate" });
  },
});
