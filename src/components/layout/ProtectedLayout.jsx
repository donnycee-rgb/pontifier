import { ProtectedRoute } from "./ProtectedRoute";
import { AppLayout } from "./AppLayout";
import { ConnectionBar } from "./ConnectionBar";

export function ProtectedLayout() {
  return (
    <ProtectedRoute>
      <AppLayout />
      <ConnectionBar />
    </ProtectedRoute>
  );
}
