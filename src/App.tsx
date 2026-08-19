import { Navigate, Route, Routes } from 'react-router-dom';
import {
  AdminLayout,
  AdminRouteLayout,
  CustomerPublicLayout,
} from './components/Layout/AdminLayout';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />
      
      <Route path="/customer" element={<CustomerPublicLayout />} />
      <Route path="/customer/table/:qrCode" element={<CustomerPublicLayout />} />

      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<AdminRouteLayout />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
