import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, ProtectedRoute } from "@/hooks/use-auth";
import "@/lib/api-interceptor"; // Initialize fetch interceptor

import { Layout } from "@/components/layout";
import Login from "@/pages/login";
import RequestAccess from "@/pages/request-access";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import Dashboard from "@/pages/dashboard";
import Leads from "@/pages/leads";
import Composer from "@/pages/composer";
import Thread from "@/pages/thread";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppRoutes() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/request-access" component={RequestAccess} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />

      {/* Protected Routes wrapped in Layout */}
      <Route path="/">
        <ProtectedRoute>
          <Layout><Dashboard /></Layout>
        </ProtectedRoute>
      </Route>

      <Route path="/leads">
        <ProtectedRoute>
          <Layout><Leads /></Layout>
        </ProtectedRoute>
      </Route>

      <Route path="/compose">
        <ProtectedRoute>
          <Layout><Composer /></Layout>
        </ProtectedRoute>
      </Route>

      <Route path="/thread/:id">
        <ProtectedRoute>
          <Layout><Thread /></Layout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin">
        <ProtectedRoute requireMaster>
          <Layout><Admin /></Layout>
        </ProtectedRoute>
      </Route>

      {/* Catch-all */}
      <Route>
        <Layout><NotFound /></Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
