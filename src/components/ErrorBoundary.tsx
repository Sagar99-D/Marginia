import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading your library.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('quota exceeded')) {
        readable = 'Daily database quota exceeded. Please try again tomorrow after midnight Pacific.';
      } else if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        readable = 'You do not have permission to perform that action. Please sign in again.';
      } else if (parsed.error) {
        readable = parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#e4e7ec] rounded-xl p-8">
            <h1 className="font-serif text-2xl font-semibold text-[#16181d] mb-2">
              Unable to display this view
            </h1>
            <p className="text-sm text-[#525965] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] rounded-lg transition-colors whitespace-nowrap"
            >
              Reload library
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
