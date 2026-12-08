import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Shield, LogOut, FileText, CheckCircle, XCircle, AlertTriangle, UserX, Star, Ban, Plus, Trash2, Building2 } from 'lucide-react'

const formatCurrency = (value) => {
  if (value === null || value === undefined) return '0'
  return Math.round(Number(value)).toLocaleString()
}

function BankDashboard() {
  const navigate = useNavigate()
  
  // Get bank info from localStorage
  const bankId = parseInt(localStorage.getItem('bank_id') || '1')
  const bankName = localStorage.getItem('bank_name') || 'Bank'
  const officerName = localStorage.getItem('username') || 'Officer'
  
  const [formData, setFormData] = useState({
    national_id: '', name: '', email: '', phone: '',
    amount: '', visit_date: new Date().toISOString().split('T')[0],
    reason: '', pan_number: '', address: ''
  })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  
  const [activeTab, setActiveTab] = useState('loan')
  const [whitelist, setWhitelist] = useState([])
  const [blacklist, setBlacklist] = useState([])
  const [listForm, setListForm] = useState({
    national_id: '', customer_name: '', reason: ''
  })

  useEffect(() => {
    if (activeTab === 'whitelist') fetchWhitelist()
    else if (activeTab === 'blacklist') fetchBlacklist()
  }, [activeTab, bankId])

  const fetchWhitelist = async () => {
    try {
      const response = await axios.get(`/api/lists/whitelist/${bankId}`)
      setWhitelist(response.data)
    } catch (error) {
      console.error('Error fetching whitelist:', error)
    }
  }

  const fetchBlacklist = async () => {
    try {
      const response = await axios.get(`/api/lists/blacklist/${bankId}`)
      setBlacklist(response.data)
    } catch (error) {
      console.error('Error fetching blacklist:', error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('username')
    localStorage.removeItem('bank_id')
    localStorage.removeItem('bank_name')
    navigate('/login')
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleListFormChange = (e) => {
    setListForm({ ...listForm, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const response = await axios.post('/api/loans/check-eligibility', {
        ...formData,
        amount: parseFloat(formData.amount),
        bank_id: bankId
      })
      setResult(response.data)
    } catch (error) {
      console.error('Error checking eligibility:', error)
      alert('Error checking eligibility. Please check backend console.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddToWhitelist = async (e) => {
    e.preventDefault()
    try {
      await axios.post(`/api/lists/whitelist/${bankId}`, listForm)
      alert('Customer added to whitelist')
      setListForm({ national_id: '', customer_name: '', reason: '' })
      fetchWhitelist()
    } catch (error) {
      alert('Error: ' + (error.response?.data?.detail || error.message))
    }
  }

  const handleAddToBlacklist = async (e) => {
    e.preventDefault()
    try {
      await axios.post(`/api/lists/blacklist/${bankId}`, listForm)
      alert('Customer added to blacklist')
      setListForm({ national_id: '', customer_name: '', reason: '' })
      fetchBlacklist()
    } catch (error) {
      alert('Error: ' + (error.response?.data?.detail || error.message))
    }
  }

  const handleRemoveFromWhitelist = async (entryId) => {
    if (window.confirm('Remove this customer from whitelist?')) {
      try {
        await axios.delete(`/api/lists/whitelist/${bankId}/${entryId}`)
        fetchWhitelist()
      } catch (error) {
        alert('Error removing from whitelist')
      }
    }
  }

  const handleRemoveFromBlacklist = async (entryId) => {
    if (window.confirm('Remove this customer from blacklist?')) {
      try {
        await axios.delete(`/api/lists/blacklist/${bankId}/${entryId}`)
        fetchBlacklist()
      } catch (error) {
        alert('Error removing from blacklist')
      }
    }
  }

  const handleEddEscalate = async () => {
    const note = document.getElementById('edd_note').value
    if (note.length < 10) {
      alert('Please provide a detailed EDD justification (min 10 characters).')
      return
    }
    setLoading(true)
    try {
      const response = await axios.post('/api/loans/check-eligibility', {
        ...formData,
        amount: parseFloat(formData.amount),
        bank_id: bankId,
        reason: `${formData.reason} | EDD NOTE: ${note}`
      })
      setResult(response.data)
    } catch (error) {
      alert('Error submitting to Central Bank.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Bank Info */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8 text-bank-600" />
            <div>
              <h1 className="text-2xl font-bold text-bank-900">BankSafe</h1>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Building2 className="w-4 h-4" />
                <span className="font-semibold">{bankName}</span>
                <span className="text-gray-400">|</span>
                <span>Officer: {officerName}</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-2 text-gray-600 hover:text-red-600 transition"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 pt-6">
        <div className="flex space-x-2 border-b">
          <button
            onClick={() => setActiveTab('loan')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'loan'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            Loan Application
          </button>
          <button
            onClick={() => setActiveTab('whitelist')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'whitelist'
                ? 'border-b-2 border-green-600 text-green-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Star className="w-5 h-5 inline mr-2" />
            {bankName} Whitelist
          </button>
          <button
            onClick={() => setActiveTab('blacklist')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'blacklist'
                ? 'border-b-2 border-red-600 text-red-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Ban className="w-5 h-5 inline mr-2" />
            {bankName} Blacklist
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* LOAN APPLICATION TAB */}
        {activeTab === 'loan' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Loan Application Form */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-bank-900 mb-2 flex items-center">
                <FileText className="w-6 h-6 mr-2" />
                New Loan Application
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                Processing as: <span className="font-semibold text-bank-700">{bankName}</span>
              </p>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    National ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="national_id" value={formData.national_id} onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                    placeholder="Enter National ID / Aadhaar / SSN" required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="name" value={formData.name} onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                    placeholder="Enter full name" required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email" name="email" value={formData.email} onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                      placeholder="email@example.com" required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel" name="phone" value={formData.phone} onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                      placeholder="9876543210" required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    PAN Number <span className="text-gray-400 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="text" name="pan_number" value={formData.pan_number} onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                    placeholder="ABCDE1234F"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Loan Amount (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number" name="amount" value={formData.amount} onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                    placeholder="Enter loan amount" min="0" required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Visit Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date" name="visit_date" value={formData.visit_date} onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason for Loan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="reason" value={formData.reason} onChange={handleChange} rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                    placeholder="Explain the purpose of the loan" required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Residential Address <span className="text-gray-400 text-xs">(Optional)</span>
                  </label>
                  <textarea
                    name="address" value={formData.address} onChange={handleChange} rows="2"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                    placeholder="Full residential address"
                  />
                </div>

                <button
                  type="submit" disabled={loading}
                  className="w-full bg-bank-600 hover:bg-bank-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
                >
                  {loading ? 'Checking...' : 'Check Eligibility'}
                </button>
              </form>
            </div>

            {/* Result Display */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-bank-900 mb-6">Application Status</h2>
              
              {!result ? (
                <div className="text-center py-12 text-gray-400">
                  <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Submit an application to see the result</p>
                </div>
              ) : (
                <div>
                  {/* APPROVED - GREEN CARD */}
                  {result.status === 'CLEAR' && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-green-900 text-center mb-2">APPROVED</h3>
                      <p className="text-green-700 text-center mb-4">{result.message}</p>
                      
                      <div className="bg-white rounded-lg p-4 mb-4 border border-green-100">
                        <div className="text-center mb-3">
                          <p className="text-xs text-gray-600 mb-1">Risk Score</p>
                          <p className="text-4xl font-bold text-green-700">
                            {result.risk_score}<span className="text-lg text-gray-500">/100</span>
                          </p>
                        </div>
                        {result.ml_risk_category && (
                          <div className="text-center">
                            <span className={`inline-block px-4 py-2 rounded-full text-sm font-bold ${
                              result.ml_risk_category === 'LOW' ? 'bg-green-100 text-green-800' :
                              result.ml_risk_category === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                              result.ml_risk_category === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {result.ml_risk_category} RISK
                            </span>
                          </div>
                        )}
                      </div>
                      
                      <div className="text-sm text-green-600 space-y-1">
                        {result.whitelisted && (
                          <p className="font-semibold">✓ VIP Customer - Auto-approved</p>
                        )}
                        {result.total_existing_debt != null && Number(result.total_existing_debt) > 0 && (
                          <p>Existing Debt: ₹{formatCurrency(result.total_existing_debt)}</p>
                        )}
                        {result.active_loan_count > 0 && (
                          <p>Active Loans: {result.active_loan_count}</p>
                        )}
                        {result.linked_identities_count > 1 && (
                          <p className="text-orange-600 font-semibold">
                            ⚠️ {result.linked_identities_count} linked identities detected
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* REJECTED - RED CARD */}
                  {result.status === 'REJECTED' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <XCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-red-900 text-center mb-2">REJECTED</h3>
                      <p className="text-red-700 text-center mb-4">{result.message}</p>
                      
                      <div className="bg-white rounded-lg p-4 mb-4 border border-red-100">
                        <div className="text-center mb-3">
                          <p className="text-xs text-gray-600 mb-1">Risk Score</p>
                          <p className="text-4xl font-bold text-red-700">
                            {result.risk_score}<span className="text-lg text-gray-500">/100</span>
                          </p>
                        </div>
                        {result.ml_risk_category && (
                          <div className="text-center">
                            <span className="inline-block px-4 py-2 rounded-full text-sm font-bold bg-red-100 text-red-800">
                              {result.ml_risk_category} RISK
                            </span>
                          </div>
                        )}
                      </div>
                      
                      <div className="text-sm text-red-600 space-y-1">
                        {result.blacklisted && (
                          <p className="font-semibold">🚫 Customer is blacklisted by {bankName}</p>
                        )}
                        {result.defaulted_count && (
                          <p>Defaulted Loans: {result.defaulted_count}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ESCALATED - ENHANCED DUE DILIGENCE (EDD) CARD */}
                  {result.status === 'ESCALATE' && (
                    <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-6 shadow-lg">
                      <div className="flex items-center space-x-3 mb-4">
                        <AlertTriangle className="w-10 h-10 text-orange-600" />
                        <div>
                          <h3 className="text-xl font-bold text-orange-900">ENHANCED DUE DILIGENCE (EDD) REQUIRED</h3>
                          <p className="text-sm text-orange-700">High-Risk Multi-Bank Exposure Detected</p>
                        </div>
                      </div>
                      
                      <p className="text-orange-800 font-medium mb-4 bg-orange-100 p-3 rounded border border-orange-200">
                        {result.message}
                      </p>

                      {/* Risk Score */}
                      <div className="bg-white rounded-lg p-4 mb-4 border border-orange-100">
                        <div className="text-center mb-3">
                          <p className="text-xs text-gray-600 mb-1">Risk Score</p>
                          <p className="text-4xl font-bold text-orange-700">
                            {result.risk_score}<span className="text-lg text-gray-500">/100</span>
                          </p>
                        </div>
                      </div>

                      {/* EDD Compliance Checklist (Immersive Security Feature) */}
                      {result.requires_edd && (
                        <div className="bg-white border border-red-200 rounded-lg p-4 mb-4">
                          <h4 className="font-bold text-red-900 mb-3 flex items-center text-sm uppercase tracking-wide">
                            <Shield className="w-4 h-4 mr-2" />
                            Mandatory Officer Verification
                          </h4>
                          
                          <div className="space-y-3 mb-4">
                            <p className="text-sm text-gray-700 font-semibold">Existing Active Loans At:</p>
                            <div className="flex flex-wrap gap-2">
                              {result.existing_banks && result.existing_banks.map((bank, idx) => (
                                <span key={idx} className="bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full border border-red-200">
                                  🏦 {bank}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-3">
                            <label className="flex items-start space-x-3 p-3 bg-gray-50 rounded border border-gray-200 cursor-pointer hover:bg-gray-100 transition">
                              <input 
                                type="checkbox" 
                                id="edd_check"
                                className="mt-1 w-5 h-5 text-red-600 rounded focus:ring-red-500"
                                onChange={(e) => {
                                  const btn = document.getElementById('edd_submit_btn')
                                  const note = document.getElementById('edd_note')
                                  if (btn) {
                                    btn.disabled = !(e.target.checked && note && note.value.trim().length >= 10)
                                  }
                                }}
                              />
                              <span className="text-sm text-gray-800">
                                I confirm that I have physically verified the applicant's income documents, cross-checked their external credit report (CIBIL), and validated the purpose of this additional loan.
                              </span>
                            </label>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                EDD Justification Note <span className="text-red-500">*</span>
                              </label>
                              <textarea
                                id="edd_note"
                                rows="2"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                                placeholder="e.g., 'Verified salary slips. Loan is for medical emergency, existing loans are for separate assets.'"
                                onInput={(e) => {
                                  const btn = document.getElementById('edd_submit_btn')
                                  const checkbox = document.getElementById('edd_check')
                                  if (btn && checkbox) {
                                    btn.disabled = !(checkbox.checked && e.target.value.trim().length >= 10)
                                  }
                                }}
                              />
                              <p className="text-xs text-gray-500 mt-1">Minimum 10 characters required to escalate.</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Identity Match Details (if fraud detected) */}
                      {result.identity_match_details && result.identity_match_details.match_type && (
                        <div className="bg-red-100 border border-red-300 rounded p-3 mb-4">
                          <div className="flex items-center space-x-2 text-red-800 font-bold">
                            <UserX className="w-5 h-5" />
                            <span>IDENTITY FRAUD DETECTED!</span>
                          </div>
                          <p className="text-red-700 mt-2 text-xs">
                            Match Type: {result.identity_match_details.match_type}
                          </p>
                          <p className="text-red-700 text-xs">
                            Previous ID: {result.identity_match_details.previous_national_id_hash}
                          </p>
                        </div>
                      )}
                      
                      <div className="text-sm text-orange-600 space-y-1 mb-4">
                        {result.review_id && (
                          <p>Review ID: <span className="font-mono">#{result.review_id}</span></p>
                        )}
                        {result.total_existing_debt != null && (
                          <p>Total Existing Debt: ₹{formatCurrency(result.total_existing_debt)}</p>
                        )}
                      </div>

                      {result.requires_edd ? (
                        <button
                          id="edd_submit_btn"
                          disabled={true}
                          onClick={handleEddEscalate}
                          className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition flex items-center justify-center space-x-2"
                        >
                          <Shield className="w-5 h-5" />
                          <span>Escalate to Central Bank with EDD Clearance</span>
                        </button>
                      ) : (
                        <p className="mt-4 font-semibold text-orange-800 text-center">
                          This application has been sent to the Central Bank for review.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* WHITELIST TAB */}
        {activeTab === 'whitelist' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-green-900 mb-2 flex items-center">
                <Star className="w-6 h-6 mr-2" />
                Add to {bankName} Whitelist
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                Whitelisted customers are auto-approved at <span className="font-semibold">{bankName}</span> only.
              </p>
              
              <form onSubmit={handleAddToWhitelist} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    National ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="national_id" value={listForm.national_id} onChange={handleListFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="Enter National ID" required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
                  <input
                    type="text" name="customer_name" value={listForm.customer_name} onChange={handleListFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="Enter customer name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                  <textarea
                    name="reason" value={listForm.reason} onChange={handleListFormChange} rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="Why is this customer whitelisted?"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition"
                >
                  <Plus className="w-5 h-5 inline mr-2" />
                  Add to {bankName} Whitelist
                </button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-green-900 mb-6">
                {bankName} Whitelist ({whitelist.length})
              </h2>
              
              {whitelist.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Star className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>No customers in {bankName} whitelist</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {whitelist.map((item) => (
                    <div key={item.id} className="border border-green-200 rounded-lg p-4 bg-green-50">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">{item.customer_name || 'Unknown'}</p>
                          <p className="text-sm text-gray-600 font-mono">{item.national_id}</p>
                          {item.reason && <p className="text-sm text-gray-600 mt-2">{item.reason}</p>}
                          <p className="text-xs text-gray-500 mt-2">
                            Added: {new Date(item.added_at).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveFromWhitelist(item.id)}
                          className="text-red-600 hover:text-red-800 transition"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* BLACKLIST TAB */}
        {activeTab === 'blacklist' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-red-900 mb-2 flex items-center">
                <Ban className="w-6 h-6 mr-2" />
                Add to {bankName} Blacklist
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                Blacklisted customers are auto-rejected at <span className="font-semibold">{bankName}</span> only.
              </p>
              
              <form onSubmit={handleAddToBlacklist} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    National ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="national_id" value={listForm.national_id} onChange={handleListFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    placeholder="Enter National ID" required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
                  <input
                    type="text" name="customer_name" value={listForm.customer_name} onChange={handleListFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    placeholder="Enter customer name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="reason" value={listForm.reason} onChange={handleListFormChange} rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    placeholder="Why is this customer blacklisted?" required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition"
                >
                  <Ban className="w-5 h-5 inline mr-2" />
                  Add to {bankName} Blacklist
                </button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-red-900 mb-6">
                {bankName} Blacklist ({blacklist.length})
              </h2>
              
              {blacklist.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Ban className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>No customers in {bankName} blacklist</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {blacklist.map((item) => (
                    <div key={item.id} className="border border-red-200 rounded-lg p-4 bg-red-50">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">{item.customer_name || 'Unknown'}</p>
                          <p className="text-sm text-gray-600 font-mono">{item.national_id}</p>
                          {item.reason && <p className="text-sm text-gray-600 mt-2">{item.reason}</p>}
                          <p className="text-xs text-gray-500 mt-2">
                            Added: {new Date(item.added_at).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveFromBlacklist(item.id)}
                          className="text-red-600 hover:text-red-800 transition"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default BankDashboard