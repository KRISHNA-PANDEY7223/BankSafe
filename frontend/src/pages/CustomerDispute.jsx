import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Shield, ArrowLeft, FileText, CheckCircle, XCircle, Clock, Search, DollarSign, Calendar, Percent, Info } from 'lucide-react'

function CustomerDispute() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('loans')
  
  // Dispute forms
  const [submitForm, setSubmitForm] = useState({
    national_id: '', customer_name: '', customer_email: '',
    customer_phone: '', dispute_reason: '', evidence_description: ''
  })
  const [checkForm, setCheckForm] = useState({ national_id: '' })
  const [disputes, setDisputes] = useState([])
  const [submitResult, setSubmitResult] = useState(null)
  
  // Loan status
  const [loanCheckForm, setLoanCheckForm] = useState({ national_id: '' })
  const [loanData, setLoanData] = useState(null)
  
  const [loading, setLoading] = useState(false)

  // Dispute handlers
  const handleSubmitChange = (e) => setSubmitForm({ ...submitForm, [e.target.name]: e.target.value })
  const handleCheckChange = (e) => setCheckForm({ ...checkForm, [e.target.name]: e.target.value })
  const handleLoanCheckChange = (e) => setLoanCheckForm({ ...loanCheckForm, [e.target.name]: e.target.value })

  const handleSubmitDispute = async (e) => {
    e.preventDefault()
    setLoading(true)
    setSubmitResult(null)
    try {
      const response = await axios.post('/api/disputes/submit-dispute', submitForm)
      setSubmitResult({
        success: true,
        message: `Dispute submitted successfully! Your dispute ID is #${response.data.dispute_id}. We will review it within 3-5 business days.`,
        dispute_id: response.data.dispute_id
      })
      setSubmitForm({ national_id: '', customer_name: '', customer_email: '', customer_phone: '', dispute_reason: '', evidence_description: '' })
    } catch (error) {
      setSubmitResult({ success: false, message: error.response?.data?.detail || 'Error submitting dispute.' })
    } finally {
      setLoading(false)
    }
  }

    const handleCheckDisputes = async (e) => {
    e.preventDefault()
    setLoading(true)
    setDisputes([])
    try {
      const response = await axios.get(`/api/disputes/my-disputes/${checkForm.national_id}`)
      setDisputes(response.data || [])
      if (!response.data || response.data.length === 0) {
        alert('No disputes found for this National ID')
      }
    } catch (error) {
      console.error('Error fetching disputes:', error)
      const errorMsg = error.response?.data?.detail || error.message || 'Unknown error'
      alert(`Error fetching disputes: ${errorMsg}`)
      setDisputes([]) // Ensure disputes is always an array
    } finally {
      setLoading(false)
    }
  }

    const handleCheckLoans = async (e) => {
    e.preventDefault()
    setLoading(true)
    setLoanData(null)
    try {
      const response = await axios.get(`/api/disputes/my-loans/${loanCheckForm.national_id}`)
      setLoanData(response.data)
    } catch (error) {
      console.error('Error fetching loans:', error)
      const errorMsg = error.response?.data?.detail || error.message || 'Unknown error'
      alert(`Error fetching loan details: ${errorMsg}`)
      setLoanData(null)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      pending_review: 'bg-blue-100 text-blue-800 border-blue-300',
      under_review: 'bg-blue-100 text-blue-800 border-blue-300',
      active: 'bg-green-100 text-green-800 border-green-300',
      resolved: 'bg-green-100 text-green-800 border-green-300',
      rejected: 'bg-red-100 text-red-800 border-red-300',
      defaulted: 'bg-red-100 text-red-800 border-red-300'
    }
    const icons = {
      pending: <Clock className="w-4 h-4 inline mr-1" />,
      pending_review: <Clock className="w-4 h-4 inline mr-1" />,
      under_review: <Search className="w-4 h-4 inline mr-1" />,
      active: <CheckCircle className="w-4 h-4 inline mr-1" />,
      resolved: <CheckCircle className="w-4 h-4 inline mr-1" />,
      rejected: <XCircle className="w-4 h-4 inline mr-1" />,
      defaulted: <XCircle className="w-4 h-4 inline mr-1" />
    }
    const labels = {
      pending: 'PENDING',
      pending_review: 'UNDER REVIEW',
      under_review: 'UNDER REVIEW',
      active: 'APPROVED & ACTIVE',
      resolved: 'RESOLVED',
      rejected: 'REJECTED',
      defaulted: 'DEFAULTED'
    }
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${styles[status] || styles.pending}`}>
        {icons[status] || icons.pending}
        {labels[status] || status.toUpperCase()}
      </span>
    )
  }

  const formatCurrency = (value) => {
    if (value === null || value === undefined) return '₹0'
    return '₹' + Math.round(Number(value)).toLocaleString()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8 text-bank-600" />
            <div>
              <h1 className="text-2xl font-bold text-bank-900">BankSafe</h1>
              <p className="text-xs text-gray-500">Customer Self-Service Portal</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="flex items-center space-x-2 text-gray-600 hover:text-bank-600 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Bank Login</span>
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="max-w-5xl mx-auto px-4 pt-6">
        <div className="flex flex-wrap gap-2 border-b">
          <button
            onClick={() => setActiveTab('loans')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'loans'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <DollarSign className="w-5 h-5 inline mr-2" />
            Check My Loans
          </button>
          <button
            onClick={() => setActiveTab('submit')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'submit'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            Submit Dispute
          </button>
          <button
            onClick={() => setActiveTab('check')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'check'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Search className="w-5 h-5 inline mr-2" />
            Track Disputes
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* ===================================================== */}
        {/* CHECK MY LOANS TAB */}
        {/* ===================================================== */}
        {activeTab === 'loans' && (
          <div>
            <div className="bg-white rounded-xl shadow-md p-8 mb-6">
              <h2 className="text-2xl font-bold text-bank-900 mb-2">Check Your Loan Status</h2>
              <p className="text-gray-600 mb-6">
                Enter your National ID to view all your loans, interest rates, EMIs, and policies.
              </p>

              <form onSubmit={handleCheckLoans} className="flex gap-3">
                <input
                  type="text"
                  name="national_id"
                  value={loanCheckForm.national_id}
                  onChange={handleLoanCheckChange}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                  placeholder="Enter your National ID"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-bank-600 hover:bg-bank-700 text-white font-semibold px-8 py-3 rounded-lg transition disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Check Status'}
                </button>
              </form>
            </div>

            {loanData && (
              <div>
                {/* Customer Summary */}
                <div className="bg-gradient-to-r from-bank-600 to-bank-800 text-white rounded-xl shadow-md p-6 mb-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm opacity-80">Welcome,</p>
                      <h3 className="text-2xl font-bold">{loanData.customer.name}</h3>
                      <p className="text-sm opacity-80">{loanData.customer.email} • {loanData.customer.phone}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm opacity-80">Active Loans</p>
                      <p className="text-4xl font-bold">{loanData.total_loans}</p>
                      <p className="text-sm opacity-80 mt-1">
                        Total Debt: {formatCurrency(loanData.total_active_debt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Loans List */}
                {loanData.loans.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-md p-12 text-center">
                    <DollarSign className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-500">No loan records found for this National ID</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {loanData.loans.map((loan, idx) => (
                      <div key={loan.id || idx} className="bg-white rounded-xl shadow-md p-6">
                        {/* Loan Header */}
                        <div className="flex justify-between items-start mb-4 pb-4 border-b">
                          <div>
                            <p className="text-sm text-gray-500">Loan #{loan.id}</p>
                            <p className="font-bold text-xl text-bank-900">{formatCurrency(loan.amount)}</p>
                            <p className="text-sm text-gray-600">{loan.bank_name}</p>
                          </div>
                          {getStatusBadge(loan.status)}
                        </div>

                        {/* APPROVED LOAN - Show Interest, EMI, Policy */}
                        {loan.status === 'active' && (
                          <div>
                            {/* Key Details Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                              <div className="bg-green-50 p-3 rounded-lg">
                                <div className="flex items-center text-xs text-gray-600 mb-1">
                                  <Percent className="w-3 h-3 mr-1" />
                                  Interest Rate
                                </div>
                                <p className="text-xl font-bold text-green-700">{loan.interest_rate}%</p>
                                <p className="text-xs text-gray-500">per annum</p>
                              </div>
                              <div className="bg-blue-50 p-3 rounded-lg">
                                <div className="flex items-center text-xs text-gray-600 mb-1">
                                  <DollarSign className="w-3 h-3 mr-1" />
                                  Monthly EMI
                                </div>
                                <p className="text-xl font-bold text-blue-700">{formatCurrency(loan.emi)}</p>
                                <p className="text-xs text-gray-500">per month</p>
                              </div>
                              <div className="bg-purple-50 p-3 rounded-lg">
                                <div className="flex items-center text-xs text-gray-600 mb-1">
                                  <Calendar className="w-3 h-3 mr-1" />
                                  Tenure
                                </div>
                                <p className="text-xl font-bold text-purple-700">{loan.tenure_years} years</p>
                                <p className="text-xs text-gray-500">{loan.tenure_months} months</p>
                              </div>
                              <div className="bg-orange-50 p-3 rounded-lg">
                                <div className="flex items-center text-xs text-gray-600 mb-1">
                                  <Info className="w-3 h-3 mr-1" />
                                  Risk Category
                                </div>
                                <p className={`text-xl font-bold ${
                                  loan.risk_category === 'LOW' ? 'text-green-700' :
                                  loan.risk_category === 'MEDIUM' ? 'text-yellow-700' :
                                  'text-orange-700'
                                }`}>{loan.risk_category}</p>
                                <p className="text-xs text-gray-500">profile</p>
                              </div>
                            </div>

                            {/* Cost Breakdown */}
                            <div className="bg-gray-50 p-4 rounded-lg mb-4">
                              <h4 className="font-bold text-gray-800 mb-3 text-sm">Loan Cost Breakdown</h4>
                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Principal Amount:</span>
                                  <span className="font-semibold">{formatCurrency(loan.amount)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Total Interest Payable:</span>
                                  <span className="font-semibold text-red-600">{formatCurrency(loan.total_interest)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Processing Fee (1%):</span>
                                  <span className="font-semibold">{formatCurrency(loan.processing_fee)}</span>
                                </div>
                                <div className="flex justify-between pt-2 border-t font-bold">
                                  <span>Total Amount Payable:</span>
                                  <span className="text-bank-700">{formatCurrency(loan.total_payable + loan.processing_fee)}</span>
                                </div>
                              </div>
                            </div>

                            {/* Policy Details */}
                            <div className="border border-gray-200 rounded-lg p-4">
                              <h4 className="font-bold text-gray-800 mb-3 text-sm flex items-center">
                                <Info className="w-4 h-4 mr-2" />
                                Loan Policy & Terms
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                <div>
                                  <p className="text-gray-500 text-xs">Prepayment Charges</p>
                                  <p className="text-gray-800">{loan.prepayment_charges}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs">Late Payment Penalty</p>
                                  <p className="text-gray-800">{loan.late_payment_penalty}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs">Moratorium Period</p>
                                  <p className="text-gray-800">{loan.policy_details.moratorium_period}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs">Foreclosure</p>
                                  <p className="text-gray-800">{loan.policy_details.foreclosure}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs">Part Payment</p>
                                  <p className="text-gray-800">{loan.policy_details.part_payment}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs">Documentation</p>
                                  <p className="text-gray-800">{loan.policy_details.documentation}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* REJECTED LOAN - Show Reason */}
                        {loan.status === 'rejected' && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <h4 className="font-bold text-red-900 mb-2 flex items-center">
                              <XCircle className="w-5 h-5 mr-2" />
                              Rejection Reason
                            </h4>
                            <p className="text-red-800">{loan.reason || 'Your loan application was rejected based on our risk assessment criteria.'}</p>
                            <p className="text-sm text-red-700 mt-3">
                              If you believe this decision is incorrect, please <button 
                                onClick={() => setActiveTab('submit')}
                                className="underline font-semibold"
                              >submit a dispute</button> for review.
                            </p>
                          </div>
                        )}

                        {/* PENDING REVIEW */}
                        {loan.status === 'pending_review' && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <h4 className="font-bold text-blue-900 mb-2 flex items-center">
                              <Clock className="w-5 h-5 mr-2" />
                              Under Review
                            </h4>
                            <p className="text-blue-800">
                              Your loan application has been escalated to the Central Bank for regulatory review. 
                              You will be notified once a decision is made.
                            </p>
                            <p className="text-sm text-blue-700 mt-2">
                              Review ID: <span className="font-mono">#{loan.review_id}</span>
                            </p>
                            <p className="text-sm text-blue-700 mt-1">
                              Reason for application: {loan.reason}
                            </p>
                          </div>
                        )}

                        {/* DEFAULTED */}
                        {loan.status === 'defaulted' && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <h4 className="font-bold text-red-900 mb-2 flex items-center">
                              <XCircle className="w-5 h-5 mr-2" />
                              Loan Defaulted
                            </h4>
                            <p className="text-red-800">
                              This loan has been marked as defaulted. Please contact the bank immediately to resolve this matter.
                            </p>
                            <p className="text-sm text-red-700 mt-2">
                              Note: Defaulted loans will prevent you from getting new loans until cleared.
                            </p>
                          </div>
                        )}

                        {/* Applied Date */}
                        {loan.applied_date && (
                          <p className="text-xs text-gray-500 mt-4 pt-3 border-t">
                            Applied on: {new Date(loan.applied_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================================================== */}
        {/* SUBMIT DISPUTE TAB */}
        {/* ===================================================== */}
        {activeTab === 'submit' && (
          <div className="bg-white rounded-xl shadow-md p-8">
            <h2 className="text-2xl font-bold text-bank-900 mb-2">Submit a Dispute</h2>
            <p className="text-gray-600 mb-6">Please provide accurate information. False disputes may lead to legal action.</p>

            {submitResult && (
              <div className={`mb-6 p-4 rounded-lg border ${
                submitResult.success ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
              }`}>
                <p className="font-semibold">{submitResult.message}</p>
              </div>
            )}

            <form onSubmit={handleSubmitDispute} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">National ID <span className="text-red-500">*</span></label>
                  <input type="text" name="national_id" value={submitForm.national_id} onChange={handleSubmitChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                  <input type="text" name="customer_name" value={submitForm.customer_name} onChange={handleSubmitChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                  <input type="email" name="customer_email" value={submitForm.customer_email} onChange={handleSubmitChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone <span className="text-red-500">*</span></label>
                  <input type="tel" name="customer_phone" value={submitForm.customer_phone} onChange={handleSubmitChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Dispute <span className="text-red-500">*</span></label>
                <textarea name="dispute_reason" value={submitForm.dispute_reason} onChange={handleSubmitChange} rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Supporting Evidence (Optional)</label>
                <textarea name="evidence_description" value={submitForm.evidence_description} onChange={handleSubmitChange} rows="3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-bank-600 hover:bg-bank-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50">
                {loading ? 'Submitting...' : 'Submit Dispute'}
              </button>
            </form>
          </div>
        )}

        {/* ===================================================== */}
        {/* TRACK DISPUTES TAB */}
        {/* ===================================================== */}
        {activeTab === 'check' && (
          <div>
            <div className="bg-white rounded-xl shadow-md p-8 mb-6">
              <h2 className="text-2xl font-bold text-bank-900 mb-2">Check Your Dispute Status</h2>
              <p className="text-gray-600 mb-6">Enter your National ID to view all your disputes.</p>
              <form onSubmit={handleCheckDisputes} className="flex gap-3">
                <input type="text" name="national_id" value={checkForm.national_id} onChange={handleCheckChange}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500" required />
                <button type="submit" disabled={loading}
                  className="bg-bank-600 hover:bg-bank-700 text-white font-semibold px-8 py-3 rounded-lg transition disabled:opacity-50">
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </form>
            </div>

            {disputes.length > 0 && (
              <div className="bg-white rounded-xl shadow-md p-8">
                <h3 className="text-xl font-bold text-bank-900 mb-6">Your Disputes ({disputes.length})</h3>
                <div className="space-y-4">
                  {disputes.map((dispute) => (
                    <div key={dispute.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="text-sm text-gray-500">Dispute ID</p>
                          <p className="font-mono font-bold text-lg">#{dispute.id}</p>
                        </div>
                        {getStatusBadge(dispute.status)}
                      </div>
                      <div className="space-y-2 text-sm">
                        <div>
                          <p className="text-gray-500">Reason</p>
                          <p className="text-gray-800">{dispute.dispute_reason}</p>
                        </div>
                        {dispute.evidence_description && (
                          <div>
                            <p className="text-gray-500">Evidence</p>
                            <p className="text-gray-800">{dispute.evidence_description}</p>
                          </div>
                        )}
                        {dispute.resolution_notes && (
                          <div className="bg-gray-50 p-3 rounded">
                            <p className="text-gray-500 text-xs">Resolution Notes</p>
                            <p className="text-gray-800">{dispute.resolution_notes}</p>
                          </div>
                        )}
                        <div className="flex justify-between text-xs text-gray-500 pt-2 border-t">
                          <span>Submitted: {new Date(dispute.created_at).toLocaleString()}</span>
                          {dispute.resolved_at && <span>Resolved: {new Date(dispute.resolved_at).toLocaleString()}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default CustomerDispute