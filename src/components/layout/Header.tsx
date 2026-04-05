import { Sun, Moon, Monitor, User, LogOut } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useTheme } from "./ThemeProvider";
import { useAppContext } from "../../Context";
import { ServerNotificationsBadge } from "../../pages/etke/ServerNotificationsBadge";
import { AdminClientConfigItems } from "../../pages/users/fields/AdminClientConfigItems";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { Separator } from "~/components/ui/separator";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";

type ThemeOption = "light" | "dark" | "system";

const themeOptions: { value: ThemeOption; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "Light", icon: <Sun size={16} /> },
  { value: "dark", label: "Dark", icon: <Moon size={16} /> },
  { value: "system", label: "System", icon: <Monitor size={16} /> },
];

export function Header() {
  const { etkeccAdmin } = useAppContext();
  const { theme, setTheme, resolvedTheme } = useTheme();

  const currentThemeIcon = resolvedTheme === "dark" ? <Moon size={18} /> : <Sun size={18} />;
  const userId = localStorage.getItem("user_id") ?? "Admin";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card text-card-foreground border-border px-4 shadow-sm">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4!" />
      <h1 className="flex-1 truncate text-base font-semibold" />

      <div className="flex items-center gap-1">
        {etkeccAdmin && <ServerNotificationsBadge />}

        {/* Theme dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Toggle theme">
              {currentThemeIcon}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {themeOptions.map(opt => (
              <DropdownMenuItem
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={theme === opt.value ? "font-semibold" : ""}
              >
                {opt.icon}
                {opt.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="User menu">
              <User size={20} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>{userId}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/users/$userId" params={{ userId: encodeURIComponent(userId) }}>
                Profile
              </Link>
            </DropdownMenuItem>
            <AdminClientConfigItems />
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => {
                localStorage.clear();
                window.location.href = "/login";
                window.location.reload();
              }}
            >
              <LogOut size={16} />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default Header;
