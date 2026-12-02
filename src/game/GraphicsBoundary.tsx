import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null; attempt: number };

export default class GraphicsBoundary extends Component<Props, State> {
  override state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  override render() {
    if (this.state.error) {
      if (!this.state.error.message.includes("Error creating WebGL context")) throw this.state.error;
      return (
        <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
          <div className="max-w-md text-center" role="alert">
            <h1 className="text-xl font-semibold tracking-tight">3D graphics are unavailable</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              XNOVA City needs WebGL 2 to display the world. Try enabling hardware acceleration in your browser, updating your browser or graphics drivers, or opening the city on another device.
            </p>
            <button
              type="button"
              onClick={() => this.setState(({ attempt }) => ({ error: null, attempt: attempt + 1 }))}
              className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Try again
            </button>
          </div>
        </main>
      );
    }
    return <div key={this.state.attempt}>{this.props.children}</div>;
  }
}
