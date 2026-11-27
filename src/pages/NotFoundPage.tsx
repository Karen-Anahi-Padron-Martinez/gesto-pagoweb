import { ButtonLink } from '../components/Button';
import { EmptyState } from '../components/States';

export default function NotFoundPage() {
  return (
    <EmptyState
      title="Página no encontrada"
      message="La dirección que buscas no existe."
      action={<ButtonLink to="/catalogo">Ir al catálogo</ButtonLink>}
    />
  );
}
