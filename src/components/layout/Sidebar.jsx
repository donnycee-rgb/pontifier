import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  UserCog,
  UserCircle,
  LogOut,
  BarChart3,
  PhoneCall,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import { BrandMark } from "../ui/BrandMark";

const linkClass = ({ isActive }) =>
  [
    "relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-[13.5px] font-medium no-underline transition-colors",
    isActive
      ? "bg-gradient-to-r from-[#4a4e56] to-[#383b42] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_14px_rgba(0,0,0,0.35)] before:absolute before:-left-0.5 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-white"
      : "text-[#d4d7dc] hover:bg-white/5 hover:text-white",
  ].join(" ");

export function Sidebar({ onCloseMobile }) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";
  const name = user?.name || "";
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0)).join("").toUpperCase() || "?";
  const role = user?.role ? user.role.replace("_", " ") : "";

  const links = [
    isAdmin && { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
    isAdmin && { to: "/analytics", label: "Analytics", Icon: BarChart3 },
    { to: "/call-list", label: "Call list", Icon: PhoneCall },
    { to: "/register", label: "Register", Icon: ClipboardList },
    { to: "/delegates", label: "Delegates", Icon: Users },
    isAdmin && { to: "/team", label: "Team", Icon: UserCog },
    { to: "/account", label: "My Account", Icon: UserCircle },
  ].filter(Boolean);

  return (
    <aside className="sticky top-0 z-20 hidden h-screen w-[196px] shrink-0 flex-col overflow-hidden bg-gradient-to-b from-[#2c2f35] via-[#1f2126] to-[#141519] text-white min-[900px]:top-2 min-[900px]:flex min-[900px]:h-[calc(100vh-16px)]">
      {/* Campus photo fading up from the bottom, plus a diagonal light streak */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-cover bg-center opacity-55 grayscale [mask-image:linear-gradient(to_bottom,transparent,black_40%,black_70%,transparent)]"
        style={{ backgroundImage: "url(/images/campus-bg.jpg)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-24 h-[420px] w-[260px] rotate-[28deg] bg-gradient-to-b from-white/0 via-white/[0.06] to-white/0"
      />

      <div className="relative flex items-center gap-2.5 px-5 pb-6 pt-6">
        <BrandMark size={34} className="rounded-lg" />
        <div className="min-w-0">
          <div className="text-[19px] font-semibold leading-tight tracking-tight">Pontifex</div>
          <div className="mt-0.5 text-[8.5px] font-medium uppercase tracking-[0.22em] text-[#b9bdc4]">Arete in Action</div>
        </div>
      </div>

      <nav className="relative flex flex-col gap-1 px-2.5" aria-label="Main">
        {links.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={linkClass} onClick={onCloseMobile}>
            <Icon className="size-[19px]" strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="relative mt-auto p-2.5">
        <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#1c1e22]/85 p-3 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] text-sm font-bold text-[#111318] ring-2 ring-white/15">
              {initials}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-[13.5px] font-semibold">{name}</span>
              <span className="w-fit rounded-md bg-[#3a3d44] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#e5e7eb]">{role}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent px-1 py-1 text-[13px] font-medium text-[#d4d7dc] transition-colors hover:text-white"
          >
            <LogOut className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
