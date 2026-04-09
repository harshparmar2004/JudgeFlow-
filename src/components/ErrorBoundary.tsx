import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let errorMessage = "An unexpected error occurred.";
      let isFirestorePermissionError = false;
      
      try {
        if (this.state.error?.message) {
          const errInfo = JSON.parse(this.state.error.message);
          if (errInfo.error && errInfo.error.includes('permission-denied')) {
            isFirestorePermissionError = true;
            errorMessage = "You do not have permission to access this data or perform this action.";
          }
        }
      } catch (e) {
        // Not a JSON error message, use default
      }

      return (
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-xl shadow-sm border border-neutral-200 max-w-md w-full">
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <h2 className="text-xl font-semibold">Something went wrong</h2>
            </div>
            
            <p className="text-neutral-600 mb-6">
              {errorMessage}
            </p>
            
            {isFirestorePermissionError && (
              <p className="text-sm text-neutral-500 mb-6 bg-neutral-100 p-3 rounded-md">
                If you believe you should have access, please contact an administrator to update your role.
              </p>
            )}
            
            <button
              onClick={() => window.location.href = '/'}
              className="w-full bg-neutral-900 text-white py-2 px-4 rounded-lg hover:bg-neutral-800 transition-colors"
            >
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
