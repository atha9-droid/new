import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected interface error occurred.';
    let details: string | undefined;

    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed === 'object' && parsed.operationType) {
        message = 'A database permission or connectivity error occurred.';
        details = `${parsed.operationType} on ${parsed.path || 'collection'}: ${parsed.error}`;
      }
    } catch {
      // Standard Error object
    }

    return { hasError: true, message, details };
  }

  componentDidCatch(error: Error) {
    console.error('ZanFest UI boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07070A] text-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#101016] border border-[#262635] p-8 space-y-5">
            <div className="flex items-center gap-3 text-[#F59E0B]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
            </div>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">{this.state.message}</p>
            {this.state.details && (
              <p className="text-xs text-[#9CA3AF] bg-[#15151E] border border-[#262635] p-3 font-mono break-all">
                {this.state.details}
              </p>
            )}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reload ZanFest
              </button>
              <a
                href="/"
                className="px-4 py-2.5 border border-[#262635] text-sm text-[#CBD5E1] hover:text-white hover:border-[#3B82F6] transition-colors"
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
