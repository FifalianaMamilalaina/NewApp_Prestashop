/**
 * Layout Backoffice
 *
 * Contenu centre, sans sidebar ni header.
 */
import { Outlet } from "react-router-dom";

export default function AppLayout() {
  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>
      <Outlet />
    </div>
  );
}
