import { useDemo, useTrackerPath } from "@/lib/demo";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Briefcase, BellRing, CalendarDays, BarChart3, Plus, Compass, UserRound, LogOut } from "lucide-react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAccountOptions } from "@/lib/jobs";
import { flushSync } from 'react-dom';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ApplicationForm } from "./ApplicationForm";
import { UserAvatar } from "./UserAvatar";
import type { Application } from "@/lib/jobs";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/applications", label: "My Applications", icon: Briefcase },
  { to: "/events", label: "Upcoming Events", icon: BellRing },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/statistics", label: "Statistics", icon: BarChart3 },
  { to: "/profile", label: "Personal Profile", icon: UserRound },
] as const;

const FormCtx = createContext<{ openForm: (app?: Application) => void }>({ openForm: () => {} });
export const useApplicationForm = () => useContext(FormCtx);

function AppSidebar({ onAdd }: { onAdd: () => void }) {
  const demo = useDemo();
  const trackerPath = useTrackerPath();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1 py-2">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Compass className="size-4" />
          </div>
          <div className="leading-tight group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-bold text-sidebar-primary">JobTrack</p>
            <p className="text-[11px] text-sidebar-foreground/70">Job Application Manager</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Add Application" onClick={() => { setOpenMobile(false); onAdd(); }}
                className="mb-2 bg-sidebar-primary font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground">
                <Plus /> <span>Add Application</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {NAV.filter(n => !demo || n.to !== "/profile").map((n) => {
              const to = n.to === "/profile" ? n.to : trackerPath(n.to);
              const active = path.startsWith(to);
              return (
                <SidebarMenuItem key={n.to}>
                  <SidebarMenuButton asChild isActive={active} tooltip={n.label}>
                    <Link to={to} onClick={() => setOpenMobile(false)}>
                      <n.icon /> <span>{n.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <p className="px-2 pb-1 text-[11px] text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
          {demo ? "Demo · This tab only" : "Private account"}
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const demo = useDemo();
  const { data } = useSuspenseQuery(useAccountOptions());
  const [signingOut, setSigningOut] = useState(false);
  async function signOut() {
    flushSync(() => setSigningOut(true));
    if (demo) { await navigate({ to: "/auth", replace: true }); return; }
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await navigate({ to: '/auth', replace: true });
  }
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Application | null>(null);
  const openForm = useCallback((app?: Application) => {
    setEditing(app ?? null);
    setOpen(true);
  }, []);

  if (signingOut) return <div className="min-h-svh bg-background" />;
  return (
    <FormCtx.Provider value={{ openForm }}>
      <SidebarProvider>
        <AppSidebar onAdd={() => openForm()} />
        <SidebarInset className="min-w-0 bg-background">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-6">
            <SidebarTrigger />
            <div className="flex-1" />
            {demo ? <><span className="text-xs font-semibold text-muted-foreground">Demo · This tab only</span><Button variant="outline" size="sm" asChild><Link to="/auth">Log In</Link></Button></> : <Button variant="ghost" size="sm" asChild className="max-w-48 gap-2 truncate"><Link to="/profile"><UserAvatar name={data.profile.display_name} path={data.profile.avatar_url} className="size-7 text-[10px]" /><span className="hidden truncate sm:inline">{data.profile.display_name || 'My profile'}</span></Link></Button>}
            <Button variant="ghost" size="icon" aria-label={demo ? "Exit demo" : "Log Out"} title={demo ? "Exit demo" : "Log Out"} onClick={signOut}><LogOut /></Button>
            <Button size="sm" onClick={() => openForm()}>
              <Plus /> Add Application
            </Button>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">{children}</main>
        </SidebarInset>
        <ApplicationForm open={open} onOpenChange={setOpen} editing={editing} />
      </SidebarProvider>
    </FormCtx.Provider>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
