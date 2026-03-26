import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  Users, 
  PenTool, 
  MessageSquare, 
  Settings,
  Bell,
  LogOut,
  ChevronDown
} from "lucide-react";
import { useListNotifications, useMarkAllNotificationsRead } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Lead Finder", icon: Users },
  { href: "/compose", label: "Outreach Composer", icon: PenTool },
  { href: "/admin", label: "Admin Settings", icon: Settings, requireMaster: true },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const { data: notifData, refetch } = useListNotifications({
    query: { refetchInterval: 60000 } // Poll every 60s
  });
  const { mutate: markAllRead } = useMarkAllNotificationsRead({
    mutation: { onSuccess: () => refetch() }
  });

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <motion.aside 
        initial={{ x: -250 }}
        animate={{ x: 0 }}
        className="w-64 bg-sidebar text-sidebar-foreground flex flex-col shadow-xl z-20 relative"
      >
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2 text-primary">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-teal-400 flex items-center justify-center text-white font-display font-bold text-xl shadow-lg shadow-primary/20">
              P
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-white">PrognosAI</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            if (item.requireMaster && user?.role !== "master") return null;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            
            return (
              <Link key={item.href} href={item.href} className="block">
                <div className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all duration-200
                  ${isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-slate-400 hover:bg-sidebar-accent hover:text-white"
                  }
                `}>
                  <item.icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-slate-500"}`} />
                  {item.label}
                  {isActive && (
                    <motion.div layoutId="active-indicator" className="absolute left-0 w-1 h-8 bg-primary rounded-r-full" />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-sidebar-accent/50 border border-sidebar-border">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-white uppercase">
              {user?.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
            </div>
            <button onClick={logout} className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-border flex items-center justify-between px-8 shadow-sm z-10">
          <div>
            <h1 className="font-display font-semibold text-lg text-slate-800 capitalize">
              {location === "/" ? "Dashboard" : location.split("/")[1].replace("-", " ")}
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <Popover>
              <PopoverTrigger asChild>
                <button className="relative p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600">
                  <Bell className="w-5 h-5" />
                  {notifData?.unreadCount ? (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full ring-2 ring-white" />
                  ) : null}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0 rounded-xl shadow-xl border-slate-200">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-xl">
                  <h3 className="font-semibold text-slate-800">Notifications</h3>
                  {notifData?.unreadCount ? (
                    <button onClick={() => markAllRead()} className="text-xs text-primary hover:underline font-medium">
                      Mark all read
                    </button>
                  ) : null}
                </div>
                <div className="max-h-[300px] overflow-y-auto p-2">
                  {!notifData?.notifications?.length ? (
                    <div className="p-4 text-center text-sm text-slate-500">No notifications</div>
                  ) : (
                    notifData.notifications.map((n) => (
                      <div key={n.id} className={`p-3 rounded-lg text-sm mb-1 ${n.isRead ? 'bg-transparent text-slate-600' : 'bg-primary/5 text-slate-800 font-medium'}`}>
                        <p>{n.message}</p>
                        <p className="text-xs text-slate-400 mt-1">{formatDistanceToNow(new Date(n.createdAt))} ago</p>
                      </div>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="max-w-7xl mx-auto h-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
