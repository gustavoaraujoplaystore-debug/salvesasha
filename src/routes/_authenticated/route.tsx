import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location, context }) => {
    const { data, error } = await context.supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/entrar", search: { redirect: location.href } });
    }
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Outlet />
      <SiteFooter />
    </div>
  );
}
