import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import BankDashboard from './pages/BankDashboard'
import CentralDashboard from './pages/CentralDashboard'
import CustomerDispute from './pages/CustomerDispute'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/bank" element={<BankDashboard />} />
        <Route path="/central" element={<CentralDashboard />} />
        <Route path="/customer" element={<CustomerDispute />} />
      </Routes>
    </Router>
  )
}

export default App