import { isRouteErrorResponse, useRouteError } from "react-router";
import { ErrorState, Spinner } from "@/components/ui";

export function RouteFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas">
      <Spinner className="size-7" />
    </div>
  );
}

export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error instanceof Error ? error.message : undefined;
  return (
    <div className="grid min-h-screen place-items-center bg-canvas p-6">
      <ErrorState message={message} onRetry={() => window.location.reload()} />
    </div>
  );
}
