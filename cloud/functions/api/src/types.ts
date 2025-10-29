export interface RequestEvent {
  path: string;
  httpMethod: string;
  headers: Record<string, string>;
  queryStringParameters?: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface AuthUser {
  id: string;
  roles: string[];
}

export interface RequestContext {
  event: RequestEvent;
  app: any;
  db: any;
  user?: AuthUser;
  params: Record<string, any>;
  query: Record<string, string | undefined>;
  body: Record<string, any>;
}

export type Handler = (ctx: RequestContext) => Promise<any>;

export interface Route {
  method: string;
  pattern: RegExp;
  handler: Handler;
  auth?: boolean;
  roles?: string[];
}
