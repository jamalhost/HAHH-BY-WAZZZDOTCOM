import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kendala tidak terduga.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App ErrorBoundary:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120] p-6">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center hah-card-shadow-soft">
            <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-[#FF5C8A] text-white font-display font-extrabold text-2xl flex items-center justify-center">
              ?!
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Waduh, Layar Sempat Ngelag!
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Tenang, skor lokalmu tetap aman tersimpan di perangkat ini. Muat ulang halaman untuk lanjut bermain.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-3.5 text-sm font-bold text-white border-2 border-slate-900 hah-card-shadow-dark hah-btn-press cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Permainan
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
