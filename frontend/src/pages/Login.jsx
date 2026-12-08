import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { Shield, Lock, User, Users } from 'lucide-react'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    
    try {
      const response = await axios.post('/api/banks/login', {
        username,
        password
      })
      
      // Store all user info including bank
      localStorage.setItem('token', response.data.access_token)
      localStorage.setItem('role', response.data.role)
      localStorage.setItem('username', response.data.username)
      
      if (response.data.bank) {
        localStorage.setItem('bank_id', response.data.bank.id.toString())
        localStorage.setItem('bank_name', response.data.bank.name)
      }
      
      // Navigate based on role
         // Navigate based on role OR username (to be extra safe)
      if (response.data.role === 'central' || response.data.username.includes('central')) {
        navigate('/central')
   } else {
     navigate('/bank')
   }
    } catch (err) {
      setError('Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-bank-800 to-bank-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="flex justify-center mb-6">
          <div className="bg-bank-600 p-4 rounded-full">
            <Shield className="w-12 h-12 text-white" />
          </div>
        </div>
        
        <h1 className="text-3xl font-bold text-center text-bank-900 mb-2">BankSafe</h1>
        <p className="text-center text-gray-600 mb-8">Secure Inter-Bank Fraud Prevention</p>
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500 focus:border-transparent"
                placeholder="Enter username"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500 focus:border-transparent"
                placeholder="Enter password"
                required
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-bank-600 hover:bg-bank-700 text-white font-semibold py-3 rounded-lg transition duration-200 disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Customer Portal Link */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <Link
            to="/customer"
            className="flex items-center justify-center space-x-2 w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-lg transition duration-200"
          >
            <Users className="w-5 h-5" />
            <span>Customer Dispute Portal</span>
          </Link>
          <p className="text-center text-xs text-gray-500 mt-2">
            Wrongly flagged? Submit a dispute here (No login required)
          </p>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p className="font-semibold">Demo Credentials:</p>
          <div className="mt-2 space-y-1">
            <p>HDFC: <code className="bg-gray-100 px-2 py-1 rounded">hdfc_officer</code> / <code className="bg-gray-100 px-2 py-1 rounded">password123</code></p>
            <p>ICICI: <code className="bg-gray-100 px-2 py-1 rounded">icici_officer</code> / <code className="bg-gray-100 px-2 py-1 rounded">password123</code></p>
            <p>Central: <code className="bg-gray-100 px-2 py-1 rounded">central_admin</code> / <code className="bg-gray-100 px-2 py-1 rounded">password123</code></p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login