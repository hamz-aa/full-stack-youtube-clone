import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import useBreakpoint from "../../hooks/useBreakpoint";
import BottomNav from "./BottomNav";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import PageFallback from "../PageFallback";
import "./shell.css";

const AUTH_PATHS = ["/signin", "/signup"];

export default function AppShell() {
  const bp = useBreakpoint();
  const { pathname } = useLocation();
  const mobile = bp === "mobile";
  const onWatch = pathname.startsWith("/video/");
  const onAuth = AUTH_PATHS.includes(pathname);

  // Sign in / sign up are a full-screen sheet on phones.
  if (onAuth && mobile) {
    return (
      <main id="main" className="app__main app__main--bare">
        <div key={pathname} className="route-fade">
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    );
  }

  // The watch page gives the player the whole width on large screens.
  const showSidebar = !mobile && !onAuth && !(onWatch && bp === "full");

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TopBar mobile={mobile} />
      <div className="app__body">
        {showSidebar && <Sidebar compact={bp === "rail"} />}
        <main id="main" className="app__main" tabIndex={-1}>
          <div key={pathname} className="route-fade">
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      {mobile && <BottomNav />}
    </div>
  );
}
