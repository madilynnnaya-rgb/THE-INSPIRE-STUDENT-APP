import worker from "../../worker/index";

export const onRequest = async (context: {
  request: Request;
  env: Record<string, unknown>;
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException?: () => void;
}) => worker.fetch(context.request, context.env as never, context);
