// ─── src/components/common/ErrorBoundary.tsx ─────────────────────────────────
// Catches any uncaught render error in the component tree below it.
// Without this, a single null-access crashes the whole app to a white screen.
// ─────────────────────────────────────────────────────────────────────────────

import { Component, type ReactNode, type ErrorInfo } from "react";

interface Props  { children: ReactNode; }
interface State  { hasError: boolean; error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // In production you'd send this to Sentry / Datadog / etc.
    console.error("[ErrorBoundary] Uncaught error:", error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    // Navigate home so the user lands somewhere safe
    window.location.href = "/dashboard";
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-void flex items-center justify-center p-6">
        <div className="glass p-8 max-w-md w-full text-center">
          {/* Glitch icon */}
          <div className="text-6xl mb-4">⚠️</div>

          <h1 className="font-display text-2xl text-danger glow-text mb-2">
            System Error
          </h1>
          <p className="font-ui text-text-secondary text-sm mb-6">
            An unexpected error crashed this page. Your progress is safe — this is a display issue only.
          </p>

          {/* Show error message in dev, hide in prod */}
          {import.meta.env.DEV && this.state.error && (
            <pre className="bg-elevated rounded-lg p-3 text-xs text-danger text-left overflow-auto mb-6 max-h-40">
              {this.state.error.message}
            </pre>
          )}

          <div className="flex gap-3 justify-center">
            <button
              className="btn-primary"
              onClick={this.handleReset}
            >
              Return to Dashboard
            </button>
            <button
              className="btn-secondary"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
