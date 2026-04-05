import { SidebarProvider, SidebarInset } from "~/components/ui/sidebar";
import { AppSidebar } from "./Sidebar";
import { EtkeAttribution } from "./EtkeAttribution";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
        <EtkeAttribution />
      </SidebarInset>
    </SidebarProvider>
  );
}

export default AppShell;
