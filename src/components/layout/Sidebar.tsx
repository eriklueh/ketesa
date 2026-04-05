import {
  Users,
  DoorOpen,
  Flag,
  Compass,
  KeyRound,
  ListTodo,
  BarChart3,
  Globe,
  Gavel,
  CreditCard,
  HeadphonesIcon,
  History,
  Bell,
  Activity,
  ChevronLeft,
  LayoutDashboard,
  Sun,
  Moon,
  Monitor,
  User,
  LogOut,
  ChevronsUpDown,
} from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useAppContext } from "../../Context";
import { useTheme } from "./ThemeProvider";
import { ServerStatusBadge } from "../../pages/etke/ServerStatusBadge";
import { ServerNotificationsBadge } from "../../pages/etke/ServerNotificationsBadge";
import { AdminClientConfigItems } from "../../pages/users/fields/AdminClientConfigItems";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "~/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";

// ---------------------------------------------------------------------------
// Theme toggle cycle: light → dark → system → light ...
// ---------------------------------------------------------------------------
type ThemeValue = "light" | "dark" | "system";
const themeOrder: ThemeValue[] = ["light", "dark", "system"];
const themeIcons: Record<ThemeValue, React.ReactNode> = {
  light: <Sun className="size-4" />,
  dark: <Moon className="size-4" />,
  system: <Monitor className="size-4" />,
};
const themeLabels: Record<ThemeValue, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

export function AppSidebar() {
  const { etkeccAdmin } = useAppContext();
  const etkeEnabled = Boolean(etkeccAdmin);
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { theme, setTheme } = useTheme();
  const userId = localStorage.getItem("user_id") ?? "Admin";
  const displayName = userId.replace(/^@/, "").split(":")[0] || "Admin";

  const _cycleTheme = () => {
    const idx = themeOrder.indexOf(theme as ThemeValue);
    setTheme(themeOrder[(idx + 1) % themeOrder.length]);
  };

  return (
    <Sidebar collapsible="icon">
      {/* ── Header: Logo + collapse toggle ── */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="Ketesa" onClick={toggleSidebar}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <LayoutDashboard className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Ketesa</span>
                <span className="truncate text-xs text-muted-foreground">Admin Panel</span>
              </div>
              <ChevronLeft
                className={`ml-auto size-4 transition-transform duration-200 ${isCollapsed ? "rotate-180" : ""}`}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarSeparator />

      {/* ── Navigation ── */}
      <SidebarContent>
        {/* Server group - etke.cc only */}
        {etkeEnabled && (
          <SidebarGroup>
            <SidebarGroupLabel>Server</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/server-status"} tooltip="Server Status">
                    <Link to="/server-status">
                      <Activity />
                      <span>Server Status</span>
                    </Link>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>
                    <ServerStatusBadge inSidebar />
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname.startsWith("/server-actions")} tooltip="Server Actions">
                    <Link to="/server-actions">
                      <History />
                      <span>Server Actions</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Core management group */}
        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname.startsWith("/users")} tooltip="Users">
                  <Link to="/users">
                    <Users />
                    <span>Users</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname.startsWith("/rooms")} tooltip="Rooms">
                  <Link to="/rooms">
                    <DoorOpen />
                    <span>Rooms</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname.startsWith("/reports")} tooltip="Reports">
                  <Link to="/reports">
                    <Flag />
                    <span>Reports</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/room-directory"} tooltip="Room Directory">
                  <Link to="/room-directory">
                    <Compass />
                    <span>Room Directory</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith("/registration-tokens")}
                  tooltip="Registration Tokens"
                >
                  <Link to="/registration-tokens">
                    <KeyRound />
                    <span>Registration Tokens</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/scheduled-tasks"} tooltip="Scheduled Tasks">
                  <Link to="/scheduled-tasks">
                    <ListTodo />
                    <span>Scheduled Tasks</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname.startsWith("/statistics")} tooltip="Statistics">
                  <Link to="/statistics/user-media">
                    <BarChart3 />
                    <span>Statistics</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/destinations"} tooltip="Destinations">
                  <Link to="/destinations">
                    <Globe />
                    <span>Destinations</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/mas/policy-data"} tooltip="Policy Data">
                  <Link to="/mas/policy-data">
                    <Gavel />
                    <span>Policy Data</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* etke.cc extras */}
        {etkeEnabled && (
          <SidebarGroup>
            <SidebarGroupLabel>etke.cc</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/server-notifications"} tooltip="Notifications">
                    <Link to="/server-notifications">
                      <Bell />
                      <span>Notifications</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/billing"} tooltip="Billing">
                    <Link to="/billing">
                      <CreditCard />
                      <span>Billing</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname.startsWith("/support")} tooltip="Support">
                    <Link to="/support">
                      <HeadphonesIcon />
                      <span>Support</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarSeparator />

      {/* ── Footer: Theme + Notifications + User ── */}
      <SidebarFooter>
        <SidebarMenu>
          {/* Theme toggle */}
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="sm" tooltip={`Theme: ${themeLabels[theme as ThemeValue] ?? "System"}`}>
                  {themeIcons[theme as ThemeValue] ?? <Monitor className="size-4" />}
                  <span>Theme</span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="end" className="w-40">
                {themeOrder.map(t => (
                  <DropdownMenuItem key={t} onClick={() => setTheme(t)} className={theme === t ? "font-semibold" : ""}>
                    {themeIcons[t]}
                    {themeLabels[t]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>

          {/* Notifications badge (etke.cc) */}
          {etkeEnabled && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild size="sm" tooltip="Notifications">
                <Link to="/server-notifications">
                  <Bell className="size-4" />
                  <span>Notifications</span>
                </Link>
              </SidebarMenuButton>
              <SidebarMenuBadge>
                <ServerNotificationsBadge />
              </SidebarMenuBadge>
            </SidebarMenuItem>
          )}

          {/* User profile dropdown */}
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  tooltip={displayName}
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-muted">
                    <User className="size-4 text-muted-foreground" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{displayName}</span>
                    <span className="truncate text-xs text-muted-foreground">{userId}</span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium leading-none">{displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">{userId}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/users/$userId" params={{ userId: encodeURIComponent(userId) }}>
                    <User className="size-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <AdminClientConfigItems />
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => {
                    localStorage.clear();
                    window.location.href = "/login";
                    window.location.reload();
                  }}
                >
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

export default AppSidebar;
