import React from 'react';
import { TactileButton } from './TactileButton';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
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
    return {
      hasError: true,
      message: error?.message || 'Terjadi kendala saat memuat data aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Hanyu ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-cream-100 flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-3xl bg-white border-2 border-cream-300 p-6 text-center space-y-4">
            <h1 className="text-lg font-extrabold text-ink-900">
              Ups, ada kendala sementara
            </h1>
            <p className="text-xs text-ink-500 leading-relaxed">
              Bao Laoshi menemui gangguan teknis sementara. Progres lokalmu tetap aman.
            </p>
            {this.state.message && (
              <details className="text-left rounded-2xl bg-cream-50 border border-cream-300 px-3 py-2 text-[11px] text-ink-500">
                <summary className="cursor-pointer font-semibold text-ink-700">
                  Lihat detail kendala
                </summary>
                <p className="mt-1.5 font-mono break-words text-[10px] text-coral-700">
                  {this.state.message}
                </p>
              </details>
            )}
            <TactileButton
              variant="bamboo"
              fullWidth
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
            >
              Muat Ulang Hanyu
            </TactileButton>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
