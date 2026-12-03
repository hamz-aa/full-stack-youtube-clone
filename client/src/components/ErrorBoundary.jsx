import { Component } from "react";

// Last line of defence: a render error in any screen shows this instead of a
// blank page. Reloading starts from a clean state.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled render error:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="fatal" role="alert">
        <h1>Something went wrong</h1>
        <p>An unexpected error stopped this page from loading.</p>
        <p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload
          </button>{" "}
          <a href="/">Go to Home</a>
        </p>
      </main>
    );
  }
}
