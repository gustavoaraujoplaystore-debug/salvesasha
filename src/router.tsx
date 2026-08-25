import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient, supabase },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadDelay: 60,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
