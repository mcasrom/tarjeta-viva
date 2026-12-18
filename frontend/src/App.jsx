import { BrowserRouter, Route, Routes } from 'react-router-dom';
import CreateCard from './pages/CreateCard';
import Success from './pages/Success';
import PublicCard from './pages/PublicCard';
import Stats from './pages/Stats';
import Privacy from './pages/Privacy';
import PrivacyEn from './pages/PrivacyEn';
import Terms from './pages/Terms';
import EditCard from './pages/EditCard';
import PrintCard from './pages/PrintCard';
import Pricing from './pages/Pricing';
import QRProjects from './pages/QRProjects';
import VuelveQR from './pages/VuelveQR';
import VuelveQREn from './pages/VuelveQREn';
import VuelveQRActivate from './pages/VuelveQRActivate';
import VuelveQRRecover from './pages/VuelveQRRecover';
import VuelveQRManage from './pages/VuelveQRManage';
import VuelveQRPublic from './pages/VuelveQRPublic';
import VuelveQRPrint from './pages/VuelveQRPrint';
import Recover from './pages/Recover';
import MyCards from './pages/MyCards';
import MyCardsConfirm from './pages/MyCardsConfirm';
import ConfirmRecovery from './pages/ConfirmRecovery';
import ExampleCard from './pages/ExampleCard';
import CreateEvent from './pages/CreateEvent';
import EventSuccess from './pages/EventSuccess';
import PublicEvent from './pages/PublicEvent';
import EditEvent from './pages/EditEvent';
import SpecialCreate from './pages/SpecialCreate';
import SpecialPublic from './pages/SpecialPublic';
import SpecialManage from './pages/SpecialManage';
import SpecialEdit from './pages/SpecialEdit';
import SpecialRecover from './pages/SpecialRecover';
import SpecialPricing from './pages/SpecialPricing';

export function AppRoutes() {
  return (
    <Routes>
        <Route path="/" element={<CreateCard />} />
        <Route path="/exito/:id" element={<Success />} />
        <Route path="/tarjeta/:id" element={<PublicCard />} />
        <Route path="/imprimir/:id" element={<PrintCard />} />
        <Route path="/editar/:id" element={<EditCard />} />
        <Route path="/mis-estadisticas/:id" element={<Stats />} />
        <Route path="/precios" element={<Pricing />} />
        <Route path="/qr" element={<QRProjects />} />
        <Route path="/vuelveqr" element={<VuelveQR />} />
        <Route path="/en/vuelveqr" element={<VuelveQREn />} />
        <Route path="/vuelveqr/activar" element={<VuelveQRActivate />} />
        <Route path="/vuelveqr/recuperar" element={<VuelveQRRecover />} />
        <Route path="/vuelveqr/:id/imprimir" element={<VuelveQRPrint />} />
        <Route path="/vuelveqr/:id" element={<VuelveQRManage />} />
        <Route path="/v/:id" element={<VuelveQRPublic />} />
        <Route path="/ejemplo" element={<ExampleCard />} />
        <Route path="/eventos" element={<CreateEvent />} />
        <Route path="/evento-exito/:id" element={<EventSuccess />} />
        <Route path="/e/:id" element={<PublicEvent />} />
        <Route path="/editar-evento/:id" element={<EditEvent />} />
        <Route path="/felicitaciones" element={<SpecialCreate />} />
        <Route path="/felicitaciones/precios" element={<SpecialPricing />} />
        <Route path="/felicitaciones/recuperar" element={<SpecialRecover />} />
        <Route path="/felicitacion/:id" element={<SpecialPublic />} />
        <Route path="/felicitacion/:id/gestion" element={<SpecialManage />} />
        <Route path="/felicitacion/:id/editar" element={<SpecialEdit />} />
        <Route path="/mis-tarjetas" element={<MyCards />} />
        <Route path="/mis-tarjetas/confirmar" element={<MyCardsConfirm />} />
        <Route path="/recuperar" element={<Recover />} />
        <Route path="/recuperar/confirmar" element={<ConfirmRecovery />} />
        <Route path="/privacidad" element={<Privacy />} />
        <Route path="/en/privacidad" element={<PrivacyEn />} />
        <Route path="/terminos" element={<Terms />} />
        <Route path="*" element={<CreateCard />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
