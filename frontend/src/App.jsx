import { BrowserRouter, Route, Routes } from 'react-router-dom';
import CreateCard from './pages/CreateCard';
import Success from './pages/Success';
import PublicCard from './pages/PublicCard';
import Stats from './pages/Stats';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreateCard />} />
        <Route path="/exito/:id" element={<Success />} />
        <Route path="/tarjeta/:id" element={<PublicCard />} />
        <Route path="/mis-estadisticas/:id" element={<Stats />} />
        <Route path="*" element={<CreateCard />} />
      </Routes>
    </BrowserRouter>
  );
}
