import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "Minha jornada — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content: "Área de leitura com seu progresso nos 21 dias, no bônus e nos complementos.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <Outlet />,
});
