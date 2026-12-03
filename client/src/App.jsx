import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";

// Each screen is its own chunk, loaded when its route is first visited.
const Home = lazy(() => import("./pages/Home"));
const Watch = lazy(() => import("./pages/Watch"));
const Search = lazy(() => import("./pages/Search"));
const Trending = lazy(() => import("./pages/Trending"));
const Subscriptions = lazy(() => import("./pages/Subscriptions"));
const Library = lazy(() => import("./pages/Library"));
const History = lazy(() => import("./pages/History"));
const Channel = lazy(() => import("./pages/Channel"));
const Manage = lazy(() => import("./pages/Manage"));
const Settings = lazy(() => import("./pages/Settings"));
const SignIn = lazy(() => import("./pages/SignIn"));
const SignUp = lazy(() => import("./pages/SignUp"));
const Upload = lazy(() => import("./pages/Upload"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="trending" element={<Trending />} />
        <Route path="trends" element={<Navigate to="/trending" replace />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="library" element={<Library />} />
        <Route path="history" element={<History />} />
        <Route path="channel/:id" element={<Channel />} />
        <Route path="manage" element={<Manage />} />
        <Route path="settings" element={<Settings />} />
        <Route path="search" element={<Search />} />
        <Route path="video/:id" element={<Watch />} />
        <Route path="signin" element={<SignIn />} />
        <Route path="signup" element={<SignUp />} />
        <Route path="upload" element={<Upload />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
