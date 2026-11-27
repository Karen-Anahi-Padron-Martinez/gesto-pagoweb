import { z } from 'zod';
import { moneySchema } from './api';

/** ProductoPagoResponse (GET /api/pagos/catalogo). */
export const productSchema = z.object({
  idProducto: z.number(),
  idServicio: z.number(),
  nombreProducto: z.string(),
  nombreServicio: z.string(),
  idCatTipoServicio: z.number().nullish(),
  tipoFront: z.number(),
  tipoOperacion: z.enum(['RECARGA', 'SERVICIO']),
  categoria: z.string(),
  descripcion: z.string().nullish(),
  logoUrl: z.string().nullish(),
  /** Imagen del recibo que muestra dónde está la referencia (solo servicios). */
  imagenAyudaUrl: z.string().nullish(),
  regexReferencia: z.string().nullish(),
  montoMinimo: moneySchema.nullish(),
  montoMaximo: moneySchema.nullish(),
  montoFijo: z.boolean(),
});

export type Product = z.infer<typeof productSchema>;

export const productListSchema = z.array(productSchema);

export interface ProductGroup {
  categoria: string;
  productos: Product[];
}
