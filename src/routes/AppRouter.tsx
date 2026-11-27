import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Loader } from '../components/Loader';
import { PrivateRoute, PublicOnlyRoute, RequireOutcome, RequireProduct, RequireValidatedReference } from './guards';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const RecoverPasswordPage = lazy(() => import('../pages/RecoverPasswordPage'));
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const CatalogPage = lazy(() => import('../pages/CatalogPage'));
const ReferenceValidationPage = lazy(() => import('../pages/ReferenceValidationPage'));
const PaymentConfirmationPage = lazy(() => import('../pages/PaymentConfirmationPage'));
const PaymentResultPage = lazy(() => import('../pages/PaymentResultPage'));
const HistoryPage = lazy(() => import('../pages/HistoryPage'));
const TransactionDetailPage = lazy(() => import('../pages/TransactionDetailPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegisterPage />} />
            <Route path="/recuperar" element={<RecoverPasswordPage />} />
          </Route>

          <Route element={<PrivateRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/catalogo" replace />} />
              <Route path="/catalogo" element={<CatalogPage />} />
              <Route
                path="/pagar/referencia"
                element={
                  <RequireProduct>
                    <ReferenceValidationPage />
                  </RequireProduct>
                }
              />
              <Route
                path="/pagar/confirmacion"
                element={
                  <RequireValidatedReference>
                    <PaymentConfirmationPage />
                  </RequireValidatedReference>
                }
              />
              <Route
                path="/pagar/resultado"
                element={
                  <RequireOutcome>
                    <PaymentResultPage />
                  </RequireOutcome>
                }
              />
              <Route path="/historial" element={<HistoryPage />} />
              <Route path="/historial/:upc" element={<TransactionDetailPage />} />
              <Route path="/perfil" element={<ProfilePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
