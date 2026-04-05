import { createRootRoute, createRoute, createRouter, redirect, Outlet } from "@tanstack/react-router";
import { AppShell } from "./components/layout/AppShell";
import LoginPage from "./pages/auth/LoginPage";
import AuthCallback from "./pages/auth/AuthCallback";
import { DestinationsList } from "./pages/destinations/DestinationsList";
import { ScheduledTasksList } from "./pages/scheduled-tasks/ScheduledTasksList";
import { DatabaseRoomStats } from "./pages/statistics/DatabaseRoomStats";
import { UserMediaStats } from "./pages/statistics/UserMediaStats";
import { TokenList } from "./pages/registration-tokens/TokenList";
import { TokenCreate } from "./pages/registration-tokens/TokenCreate";
import { TokenEdit } from "./pages/registration-tokens/TokenEdit";
import { RoomDirectoryList } from "./pages/room-directory/RoomDirectoryList";
import { ReportsList } from "./pages/reports/ReportsList";
import { ReportShow } from "./pages/reports/ReportShow";
import { MASCompatSessionsPage } from "./pages/mas/CompatSessions";
import { MASOAuth2SessionsPage } from "./pages/mas/OAuth2Sessions";
import { MASPersonalSessionsPage } from "./pages/mas/PersonalSessions";
import { MASUserSessionsPage } from "./pages/mas/UserSessions";
import { MASUserEmailsPage } from "./pages/mas/UserEmails";
import { MASUpstreamOAuthLinksPage } from "./pages/mas/UpstreamOAuthLinks";
import { MASUpstreamOAuthProvidersPage } from "./pages/mas/UpstreamOAuthProviders";
import { MASPolicyDataPage } from "./pages/mas/PolicyData";
import { RoomList } from "./pages/rooms/RoomList";
import { RoomShow } from "./pages/rooms/RoomShow";
import { UserList } from "./pages/users/UserList";
import { UserCreate } from "./pages/users/UserCreate";
import { UserEdit } from "./pages/users/UserEdit";
import { ServerStatusPage } from "./pages/etke/ServerStatusPage";
import { ServerActionsPage } from "./pages/etke/ServerActionsPage";
import { ServerNotificationsPage } from "./pages/etke/ServerNotificationsPage";
import { BillingPage } from "./pages/etke/BillingPage";
import { SupportPage } from "./pages/etke/SupportPage";
import { SupportRequestPage } from "./pages/etke/SupportRequestPage";
import { UserImport } from "./pages/import-users/UserImport";
import { ScheduledCommandEdit } from "./pages/etke/schedules/ScheduledCommandEdit";
import { ScheduledCommandShow } from "./pages/etke/schedules/ScheduledCommandShow";
import { RecurringCommandEdit } from "./pages/etke/schedules/RecurringCommandEdit";

// ---------------------------------------------------------------------------
// Stub page component for routes not yet migrated
// ---------------------------------------------------------------------------

function _StubPage({ name }: { name: string }) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-2 text-foreground">{name}</h1>
      <p className="text-muted-foreground">This page has not been migrated yet.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root route — bare Outlet, no layout wrapper (login renders without AppShell)
// ---------------------------------------------------------------------------

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// ---------------------------------------------------------------------------
// Public routes (no auth required)
// ---------------------------------------------------------------------------

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const authCallbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth-callback",
  component: AuthCallback,
});

// ---------------------------------------------------------------------------
// Authenticated layout route — renders AppShell with auth guard
// ---------------------------------------------------------------------------

const authenticatedLayout = createRoute({
  getParentRoute: () => rootRoute,
  id: "authenticated",
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  beforeLoad: () => {
    const hasToken = Boolean(localStorage.getItem("access_token"));
    if (!hasToken) {
      throw redirect({ to: "/login" });
    }
  },
});

// ---------------------------------------------------------------------------
// Index route — redirect / to /users
// ---------------------------------------------------------------------------

const indexRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/users" });
  },
});

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

const usersRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/users",
  component: UserList,
});

const usersCreateRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/users/create",
  component: UserCreate,
});

const userEditRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/users/$userId",
  component: UserEdit,
});

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

const roomsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/rooms",
  component: RoomList,
});

const roomDetailRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/rooms/$roomId",
  component: RoomShow,
});

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

const reportsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/reports",
  component: ReportsList,
});

const reportDetailRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/reports/$reportId",
  component: ReportShow,
});

// ---------------------------------------------------------------------------
// Destinations (real implementation)
// ---------------------------------------------------------------------------

const destinationsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/destinations",
  component: DestinationsList,
});

// ---------------------------------------------------------------------------
// Registration Tokens
// ---------------------------------------------------------------------------

const registrationTokensRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/registration-tokens",
  component: TokenList,
});

const registrationTokensCreateRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/registration-tokens/create",
  component: TokenCreate,
});

const registrationTokenEditRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/registration-tokens/$tokenId",
  component: TokenEdit,
});

// ---------------------------------------------------------------------------
// Scheduled Tasks
// ---------------------------------------------------------------------------

const scheduledTasksRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/scheduled-tasks",
  component: ScheduledTasksList,
});

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

const databaseRoomStatsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/statistics/database-rooms",
  component: DatabaseRoomStats,
});

const userMediaStatsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/statistics/user-media",
  component: UserMediaStats,
});

// ---------------------------------------------------------------------------
// Room Directory
// ---------------------------------------------------------------------------

const roomDirectoryRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/room-directory",
  component: RoomDirectoryList,
});

// ---------------------------------------------------------------------------
// Import Users
// ---------------------------------------------------------------------------

const importUsersRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/import-users",
  component: UserImport,
});

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

const serverStatusRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-status",
  component: ServerStatusPage,
});

const serverActionsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-actions",
  component: ServerActionsPage,
});

const scheduledCommandCreateRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-actions/scheduled/create",
  component: ScheduledCommandEdit,
});

const scheduledCommandEditRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-actions/scheduled/$id",
  component: ScheduledCommandEdit,
});

const scheduledCommandShowRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-actions/scheduled/$id/show",
  component: ScheduledCommandShow,
});

const recurringCommandCreateRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-actions/recurring/create",
  component: RecurringCommandEdit,
});

const recurringCommandEditRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-actions/recurring/$id",
  component: RecurringCommandEdit,
});

const serverNotificationsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/server-notifications",
  component: ServerNotificationsPage,
});

// ---------------------------------------------------------------------------
// Billing & Support
// ---------------------------------------------------------------------------

const billingRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/billing",
  component: BillingPage,
});

const supportRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/support",
  component: SupportPage,
});

const supportRequestRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/support/$requestId",
  component: SupportRequestPage,
});

// ---------------------------------------------------------------------------
// MAS
// ---------------------------------------------------------------------------

const masCompatSessionsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/compat-sessions",
  component: MASCompatSessionsPage,
});

const masOAuth2SessionsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/oauth2-sessions",
  component: MASOAuth2SessionsPage,
});

const masPersonalSessionsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/personal-sessions",
  component: MASPersonalSessionsPage,
});

const masUserSessionsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/user-sessions",
  component: MASUserSessionsPage,
});

const masUserEmailsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/user-emails",
  component: MASUserEmailsPage,
});

const masUpstreamOAuthLinksRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/upstream-oauth-links",
  component: MASUpstreamOAuthLinksPage,
});

const masUpstreamOAuthProvidersRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/upstream-oauth-providers",
  component: MASUpstreamOAuthProvidersPage,
});

const masPolicyDataRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: "/mas/policy-data",
  component: MASPolicyDataPage,
});

// ---------------------------------------------------------------------------
// Route tree
// ---------------------------------------------------------------------------

const routeTree = rootRoute.addChildren([
  loginRoute,
  authCallbackRoute,
  authenticatedLayout.addChildren([
    indexRoute,
    usersRoute,
    usersCreateRoute,
    userEditRoute,
    roomsRoute,
    roomDetailRoute,
    reportsRoute,
    reportDetailRoute,
    destinationsRoute,
    registrationTokensRoute,
    registrationTokensCreateRoute,
    registrationTokenEditRoute,
    scheduledTasksRoute,
    databaseRoomStatsRoute,
    userMediaStatsRoute,
    roomDirectoryRoute,
    importUsersRoute,
    serverStatusRoute,
    serverActionsRoute,
    scheduledCommandCreateRoute,
    scheduledCommandEditRoute,
    scheduledCommandShowRoute,
    recurringCommandCreateRoute,
    recurringCommandEditRoute,
    serverNotificationsRoute,
    billingRoute,
    supportRoute,
    supportRequestRoute,
    masCompatSessionsRoute,
    masOAuth2SessionsRoute,
    masPersonalSessionsRoute,
    masUserSessionsRoute,
    masUserEmailsRoute,
    masUpstreamOAuthLinksRoute,
    masUpstreamOAuthProvidersRoute,
    masPolicyDataRoute,
  ]),
]);

// ---------------------------------------------------------------------------
// Router instance
// ---------------------------------------------------------------------------

export const router = createRouter({ routeTree });

// ---------------------------------------------------------------------------
// Type registration
// ---------------------------------------------------------------------------

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
