export interface HttpResponse {
  statusCode: number;
  body: unknown;
}

export interface HttpRequest<TParams = any, TBody = any, TQuery = any> {
  query?: TQuery;
  body?: TBody;
  params?: TParams;
}

export type HttpRequestWithBody<TBody> = HttpRequest<unknown, TBody> & {
  body: TBody;
};

export type HttpRequestWithParams<TParams> = HttpRequest<TParams> & {
  params: TParams;
};
