import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/Layout/AppLayout';
import Dashboard from './pages/Dashboard';
import ImportPage from './pages/ImportPage';
import ResetPage from './pages/ResetPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/reset" element={<ResetPage />} />
          <Route path="/reset" element={<ResetPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
