import { z } from 'zod';

/** Envoltura común de las respuestas exitosas del backend: ApiResponse<T>. */
export const envelopeSchema = <T extends z.ZodType>(datos: T) =>
  z.object({
    exito: z.boolean(),
    mensaje: z.string().nullish(),
    datos,
    timestamp: z.string().nullish(),
  });

/** PageResponse<T> del backend. */
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    contenido: z.array(item),
    paginaActual: z.number(),
    totalPaginas: z.number(),
    totalElementos: z.number(),
    tamanoPagina: z.number(),
    primera: z.boolean(),
    ultima: z.boolean(),
  });

export type Page<T> = {
  contenido: T[];
  paginaActual: number;
  totalPaginas: number;
  totalElementos: number;
  tamanoPagina: number;
  primera: boolean;
  ultima: boolean;
};

/** Montos: el backend los serializa como número con 2 decimales. */
export const moneySchema = z.union([z.number(), z.string()]).transform((v) => Number(v));
