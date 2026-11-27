import axios, { type AxiosRequestConfig } from 'axios';
import type { z } from 'zod';
import { env } from '../config/env';
import { envelopeSchema } from '../models/api';
import { getAccessToken, useSessionStore } from '../store/session.store';
import { toAppError } from '../utils/errors';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Peticiones donde un 401 no significa "sesión vencida" (login, logout). */
    skipAuthRedirect?: boolean;
  }
}

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.requestTimeoutMs,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

// El token viaja solo en el header Authorization, nunca en la URL
http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Todos los errores salen normalizados como AppError; un 401 cierra la sesión local
http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const appError = toAppError(error);
    const config = (error as { config?: AxiosRequestConfig }).config;
    if (appError.kind === 'unauthorized' && !config?.skipAuthRedirect) {
      useSessionStore.getState().clearSession('expired');
    }
    return Promise.reject(appError);
  },
);

export interface ApiResult<T> {
  data: T;
  message: string | null;
}

/** Valida la respuesta contra su esquema: datos mal formados nunca llegan a la UI. */
export async function request<T extends z.ZodType>(
  schema: T,
  config: AxiosRequestConfig,
): Promise<ApiResult<z.infer<T>>> {
  const response = await http.request<unknown>(config);
  try {
    const parsed = envelopeSchema(schema).parse(response.data) as { datos: z.infer<T>; mensaje?: string | null };
    return { data: parsed.datos, message: parsed.mensaje ?? null };
  } catch (error) {
    throw toAppError(error);
  }
}
