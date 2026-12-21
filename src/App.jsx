import { lazy, Suspense } from "react";
import { LogoLoader } from "./components/ui/LogoLoader";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./features/auth/AuthContext";
import { ProtectedLayout } from "./components/layout/ProtectedLayout";
import { LoginPage } from "./features/auth/LoginPage";
import { LandingPage } from "./features/landing/LandingPage";
import { startOutboxSync } from "./services/outbox.js";

// Pages load on demand so the first visit only downloads the landing and login code.
const InvitePage = lazy(() =>
  import("./features/auth/InvitePage").then((m) => ({ default: m.InvitePage }))
);
const ChangePasswordPage = lazy(() =>
  import("./features/auth/ChangePasswordPage").then((m) => ({ default: m.ChangePasswordPage }))
);
const DashboardPage = lazy(() =>
  import("./features/dashboard/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const AnalyticsPage = lazy(() =>
  import("./features/analytics/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage }))
);
const CallListPage = lazy(() =>
  import("./features/callList/CallListPage").then((m) => ({ default: m.CallListPage }))
);
const RegisterPage = lazy(() =>
  import("./features/register/RegisterPage").then((m) => ({ default: m.RegisterPage }))
);
const DelegatesPage = lazy(() =>
  import("./features/delegates/DelegatesPage").then((m) => ({ default: m.DelegatesPage }))
);
const TeamPage = lazy(() =>
  import("./features/team/TeamPage").then((m) => ({ default: m.TeamPage }))
);
const AccountPage = lazy(() =>
  import("./features/account/AccountPage").then((m) => ({ default: m.AccountPage }))
);
const GuidePage = lazy(() =>
  import("./features/onboarding/GuidePage").then((m) => ({ default: m.GuidePage }))
);

// Send any contacts saved while offline as soon as the browser reconnects
startOutboxSync();

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LogoLoader fullscreen />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/invite/:token" element={<InvitePage />} />
            <Route element={<ProtectedLayout />}>
              <Route path="/change-password" element={<ChangePasswordPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/call-list" element={<CallListPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/delegates" element={<DelegatesPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/guide" element={<GuidePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
