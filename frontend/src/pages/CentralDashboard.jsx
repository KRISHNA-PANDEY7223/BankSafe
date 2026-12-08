import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Shield, LogOut, FileCheck, TrendingUp, AlertTriangle, Gavel, Clock } from 'lucide-react'

function CentralDashboard() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('reviews')
  const [reviews, setReviews] = useState([])
  const [disputes, setDisputes] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [regulatoryReport, setRegulatoryReport] = useState(null)
  const [selectedReview, setSelectedReview] = useState(null)
  const [selectedDispute, setSelectedDispute] = useState(null)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    fetchReviews()
    fetchDisputes()
    fetchAnalytics()
    fetchRegulatoryReport()
  }, [])

  const fetchReviews = async () => {
    try {
      const response = await axios.get('/api/central/pending-reviews')
      setReviews(response.data)
    } catch (error) {
      console.error('Error fetching reviews')
    }
  }

  const fetchDisputes = async () => {
    try {
      const response = await axios.get('/api/disputes/pending-disputes')
      setDisputes(response.data)
    } catch (error) {
      console.error('Error fetching disputes')
    }
  }

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/central/analytics')
      setAnalytics(response.data)
    } catch (error) {
      console.error('Error fetching analytics')
    }
  }

  const fetchRegulatoryReport = async () => {
    try {
      const response = await axios.get('/api/central/regulatory-report')
      setRegulatoryReport(response.data)
    } catch (error) {
      console.error('Error fetching regulatory report')
    }
  }

  const handleDecision = async (reviewId, decision) => {
    try {
      await axios.put(`/api/central/review/${reviewId}/decide`, {
        status: decision,
        regulator_notes: notes
      })
      alert(`Review ${decision} successfully`)
      setSelectedReview(null)
      setNotes('')
      fetchReviews()
      fetchAnalytics()
    } catch (error) {
      alert('Error making decision')
    }
  }

  const handleResolveDispute = async (disputeId, resolution) => {
    try {
      await axios.put(`/api/disputes/dispute/${disputeId}/resolve`, {
        status: resolution,
        resolution_notes: notes
      })
      alert(`Dispute ${resolution} successfully`)
      setSelectedDispute(null)
      setNotes('')
      fetchDisputes()
    } catch (error) {
      alert('Error resolving dispute')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    navigate('/login')
  }

  const handleExportCSV = () => {
    window.open('/api/central/export-audit-logs', '_blank')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-bank-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8" />
            <h1 className="text-2xl font-bold">BankSafe - Central Bank Portal</h1>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={handleExportCSV}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition text-sm font-semibold"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              <span>Export Audit Logs (CSV)</span>
            </button>
            
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 text-white hover:text-red-300 transition"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Pending Reviews</p>
                  <p className="text-3xl font-bold text-yellow-600">{analytics.reviews.pending}</p>
                </div>
                <AlertTriangle className="w-12 h-12 text-yellow-600 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Approved</p>
                  <p className="text-3xl font-bold text-green-600">{analytics.reviews.approved}</p>
                </div>
                <FileCheck className="w-12 h-12 text-green-600 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Rejected</p>
                  <p className="text-3xl font-bold text-red-600">{analytics.reviews.rejected}</p>
                </div>
                <FileCheck className="w-12 h-12 text-red-600 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm">Active Loans</p>
                  <p className="text-3xl font-bold text-bank-600">{analytics.loans.active}</p>
                </div>
                <TrendingUp className="w-12 h-12 text-bank-600 opacity-20" />
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex space-x-2 border-b mb-6">
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'reviews'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileCheck className="w-5 h-5 inline mr-2" />
            Pending Loan Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('disputes')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'disputes'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Gavel className="w-5 h-5 inline mr-2" />
            Customer Disputes ({disputes.length})
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'reports'
                ? 'border-b-2 border-bank-600 text-bank-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <TrendingUp className="w-5 h-5 inline mr-2" />
            Regulatory Reports
          </button>
        </div>

        {/* LOAN REVIEWS TAB */}
        {activeTab === 'reviews' && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-bank-900 mb-6 flex items-center">
              <FileCheck className="w-6 h-6 mr-2" />
              Pending Loan Reviews
            </h2>

            {reviews.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileCheck className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>No pending reviews</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((item) => (
                  <div
                    key={item.review.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition cursor-pointer"
                    onClick={() => setSelectedReview(item)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-lg">{item.applicant.full_name}</h3>
                        <p className="text-sm text-gray-600">Review ID: #{item.review.id}</p>
                        <p className="text-sm text-gray-600">Bank: {item.reviewing_bank_name}</p>
                        <p className="text-sm text-gray-600">Amount: ₹{item.review.new_loan_requested_amount.toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Visit Date</p>
                        <p className="text-sm font-medium">{item.review.visit_date}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DISPUTES TAB */}
        {activeTab === 'disputes' && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-bank-900 mb-6 flex items-center">
              <Gavel className="w-6 h-6 mr-2" />
              Pending Customer Disputes
            </h2>

            {disputes.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Gavel className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>No pending disputes</p>
              </div>
            ) : (
              <div className="space-y-4">
                {disputes.map((item) => (
                  <div
                    key={item.dispute.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition cursor-pointer"
                    onClick={() => setSelectedDispute(item)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-lg">{item.dispute.customer_name}</h3>
                        <p className="text-sm text-gray-600">Dispute ID: #{item.dispute.id}</p>
                        <p className="text-sm text-gray-600">Email: {item.dispute.customer_email}</p>
                        <p className="text-sm text-gray-600">Phone: {item.dispute.customer_phone}</p>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-300">
                          <Clock className="w-4 h-4 inline mr-1" />
                          PENDING
                        </span>
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(item.dispute.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 mt-3 line-clamp-2">
                      {item.dispute.dispute_reason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* REGULATORY REPORTS TAB */}
        {activeTab === 'reports' && regulatoryReport && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-bank-800 to-bank-900 text-white rounded-xl shadow-md p-6 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Automated Regulatory Compliance Report</h2>
                <p className="text-sm opacity-80 mt-1">
                  Generated on: {new Date(regulatoryReport.report_generated_at).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => window.print()}
                className="bg-white text-bank-900 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition"
              >
                Print / Save as PDF
              </button>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl shadow-md p-5 border-l-4 border-blue-500">
                <p className="text-sm text-gray-500">Total Disbursed</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{(regulatoryReport.summary.total_loans_disbursed / 100000).toFixed(2)}L
                </p>
              </div>
              <div className="bg-white rounded-xl shadow-md p-5 border-l-4 border-red-500">
                <p className="text-sm text-gray-500">NPA Ratio</p>
                <p className="text-2xl font-bold text-red-600">
                  {regulatoryReport.summary.npa_ratio_percent}%
                </p>
                <p className="text-xs text-gray-500">
                  ({regulatoryReport.summary.npa_count} defaulted loans)
                </p>
              </div>
              <div className="bg-white rounded-xl shadow-md p-5 border-l-4 border-yellow-500">
                <p className="text-sm text-gray-500">Fraud Prevented</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {regulatoryReport.summary.rejected_to_prevent_fraud}
                </p>
                <p className="text-xs text-gray-500">Reviews rejected</p>
              </div>
              <div className="bg-white rounded-xl shadow-md p-5 border-l-4 border-green-500">
                <p className="text-sm text-gray-500">Disputes Resolved</p>
                <p className="text-2xl font-bold text-green-600">
                  {regulatoryReport.summary.resolved_disputes} / {regulatoryReport.summary.total_disputes}
                </p>
              </div>
            </div>

            {/* Bank-wise Distribution Table */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Bank-wise Loan Distribution</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-700 uppercase">
                    <tr>
                      <th className="px-4 py-3 rounded-l-lg">Bank Name</th>
                      <th className="px-4 py-3">Total Loans</th>
                      <th className="px-4 py-3 rounded-r-lg">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regulatoryReport.bank_distribution.map((bank, idx) => (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{bank.bank_name}</td>
                        <td className="px-4 py-3">{bank.total_loans}</td>
                        <td className="px-4 py-3">₹{(bank.total_amount / 100000).toFixed(2)} Lakhs</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* LOAN REVIEW MODAL */}
        {selectedReview && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-bank-900 mb-6">Review Loan Application</h2>
                
                <div className="space-y-4 mb-6">
                  <div>
                    <p className="text-sm text-gray-500">Applicant</p>
                    <p className="font-semibold">{selectedReview.applicant.full_name}</p>
                    <p className="text-sm text-gray-600">{selectedReview.applicant.email}</p>
                    <p className="text-sm text-gray-600">{selectedReview.applicant.phone}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Requested Amount</p>
                    <p className="font-semibold text-lg">₹{selectedReview.review.new_loan_requested_amount.toLocaleString()}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Reason for Loan</p>
                    <p className="font-medium">{selectedReview.review.reason_for_loan}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-2">Existing Loans</p>
                    {selectedReview.existing_loans.length === 0 ? (
                      <p className="text-gray-600">No existing loans</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedReview.existing_loans.map((loan, idx) => (
                          <div key={idx} className="bg-gray-50 p-3 rounded">
                            <p className="text-sm">Amount: ₹{loan.amount.toLocaleString()}</p>
                            <p className="text-sm">Status: <span className="font-medium">{loan.status}</span></p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Regulator Notes</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows="3"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                      placeholder="Add notes for this decision..."
                    />
                  </div>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={() => handleDecision(selectedReview.review.id, 'approved')}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition"
                  >
                    Approve Loan
                  </button>
                  <button
                    onClick={() => handleDecision(selectedReview.review.id, 'rejected')}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition"
                  >
                    Reject Loan
                  </button>
                  <button
                    onClick={() => {
                      setSelectedReview(null)
                      setNotes('')
                    }}
                    className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-3 rounded-lg transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DISPUTE RESOLUTION MODAL */}
        {selectedDispute && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-bank-900 mb-6 flex items-center">
                  <Gavel className="w-6 h-6 mr-2" />
                  Resolve Customer Dispute
                </h2>
                
                <div className="space-y-4 mb-6">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-bold text-lg mb-2">{selectedDispute.dispute.customer_name}</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-gray-500">Dispute ID</p>
                        <p className="font-mono">#{selectedDispute.dispute.id}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Submitted</p>
                        <p>{new Date(selectedDispute.dispute.created_at).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Email</p>
                        <p>{selectedDispute.dispute.customer_email}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Phone</p>
                        <p>{selectedDispute.dispute.customer_phone}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-1">Reason for Dispute</p>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-gray-800">{selectedDispute.dispute.dispute_reason}</p>
                    </div>
                  </div>

                  {selectedDispute.dispute.evidence_description && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Supporting Evidence</p>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-gray-800">{selectedDispute.dispute.evidence_description}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-500 mb-2">Customer's Loan History</p>
                    {selectedDispute.existing_loans.length === 0 ? (
                      <p className="text-gray-600 text-sm">No existing loans on record</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedDispute.existing_loans.map((loan, idx) => (
                          <div key={idx} className="bg-gray-50 p-3 rounded">
                            <p className="text-sm">Amount: ₹{loan.amount.toLocaleString()}</p>
                            <p className="text-sm">Status: <span className="font-medium">{loan.status}</span></p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Resolution Notes</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows="3"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bank-500"
                      placeholder="Explain your decision..."
                    />
                  </div>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={() => handleResolveDispute(selectedDispute.dispute.id, 'resolved')}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition"
                  >
                    Resolve in Favor of Customer
                  </button>
                  <button
                    onClick={() => handleResolveDispute(selectedDispute.dispute.id, 'rejected')}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition"
                  >
                    Reject Dispute
                  </button>
                  <button
                    onClick={() => {
                      setSelectedDispute(null)
                      setNotes('')
                    }}
                    className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-3 rounded-lg transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CentralDashboard