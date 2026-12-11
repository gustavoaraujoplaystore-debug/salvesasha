import { EntradaDiscreta } from "@/components/entrada-discreta";
import { IdiomaCheckoutProvider } from "@/hooks/use-idioma-checkout";
import { usaEntradaDiscreta } from "@/lib/idioma-checkout";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { detectarLocalDoPedido, garantirAcessosAposCadastro } from "@/lib/pagamentos.functions";
import { MetaPixel } from "@/components/meta-pixel";
import { UtmifyPixel } from "@/components/utmify-pixel";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient; supabase: typeof supabase }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content: "Um momento por dia para fortalecer sua caminhada com Deus.",
      },
      { property: "og:title", content: "21 Dias Mais Perto de Deus" },
      {
        property: "og:description",
        content: "Um momento por dia para fortalecer sua caminhada com Deus.",
      },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,500&family=Inter:wght@400;500;600;700;800&family=Karla:wght@400;500;600&family=Nunito+Sans:wght@400;600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
  }),
  loader: async () => {
    const { getPixelId } = await import("@/lib/tracking.functions");
    const { pixelId } = await getPixelId({ data: undefined });
    const local = await detectarLocalDoPedido().catch(() => null);
    return { pixelId, local };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: (props) => <ErrorComponent error={props.error as Error} reset={props.reset} />,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const pathname = useLocation({ select: location => location.pathname });
  const pagina = <Outlet />;
  const { pixelId, local } = Route.useLoaderData() ?? { pixelId: null, local: null };
  const experiencia = ["/checkout", "/upsell-1", "/upsell-2", "/donate", "/donate2", "/donate3", "/retentar", "/obrigado"].includes(pathname)
    ? <IdiomaCheckoutProvider inicial={local}>{pagina}</IdiomaCheckoutProvider> : pagina;
  const { queryClient, supabase } = Route.useRouteContext();
  const garantir = useServerFn(garantirAcessosAposCadastro);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_IN") {
        try {
          await garantir({ data: undefined });
        } catch {
          // não bloqueia a navegação
        }
      }
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      // O layout _authenticated (ssr:false) cuida do redirecionamento após sign-out
    });
    return () => subscription.unsubscribe();
  }, [queryClient, supabase, garantir]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <MetaPixel pixelId={pixelId} />
      <UtmifyPixel />
      {usaEntradaDiscreta(pathname) ? <EntradaDiscreta>{experiencia}</EntradaDiscreta> : experiencia}
      <Toaster />
    </QueryClientProvider>
  );
}
