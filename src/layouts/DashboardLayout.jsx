import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getNavLinks, findNavItem } from "../utils/navigation.js";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";
import ErrorBoundary from "../components/ErrorBoundary.jsx";

function DashboardLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // The mobile menu closes when the page changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Escape closes the mobile menu.
  useEffect(() => {
    function handleKey(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const links = getNavLinks(user.role);
  const currentItem = findNavItem(user.role, location.pathname);
  const title = currentItem ? currentItem.label : "Dashboard";

  // The browser tab shows the current page.
  useEffect(() => {
    document.title = title + " | ShelfSpace";
  }, [title]);

  return (
    <div className="dash">
      <Sidebar links={links} open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="overlay" onClick={() => setMenuOpen(false)}></div>}

      <div className="dash-main">
        <Topbar title={title} onMenu={() => setMenuOpen(true)} />
        <main className="dash-content">
          {/* key makes the boundary start fresh on every page change */}
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;