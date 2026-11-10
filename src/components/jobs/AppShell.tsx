import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Briefcase, BellRing, CalendarDays, BarChart3, Plus, Compass } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ApplicationForm } from "./ApplicationForm";
import type { Application } from "@/lib/jobs";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/applications", label: "My Applications", icon: Briefcase },
  { to: "/events", label: "Upcoming Events", icon: BellRing },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/statistics", label: "Statistics", icon: BarChart3 },
] as const;

const FormCtx = createContext<{ openForm: (app?: Application) => void }>({ openForm: () => {} });
export const useApplicationForm = () => useContext(FormCtx);

function AppSidebar({ onAdd }: { onAdd: () => void }) {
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
            <p className="text-[11px] text-sidebar-foreground/70">Job search · Finland</p>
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
            {NAV.map((n) => {
              const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
              return (
                <SidebarMenuItem key={n.to}>
                  <SidebarMenuButton asChild isActive={active} tooltip={n.label}>
                    <Link to={n.to} onClick={() => setOpenMobile(false)}>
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
          Saved in this browser
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Application | null>(null);
  const openForm = useCallback((app?: Application) => {
    setEditing(app ?? null);
    setOpen(true);
  }, []);

  return (
    <FormCtx.Provider value={{ openForm }}>
      <SidebarProvider>
        <AppSidebar onAdd={() => openForm()} />
        <SidebarInset className="bg-background">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-6">
            <SidebarTrigger />
            <div className="flex-1" />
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
