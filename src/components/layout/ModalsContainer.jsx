import { AnimatePresence, motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'

// Import all modals
import AddJobModal from '../AddJobModal'
import DeleteConfirmModal from '../DeleteConfirmModal'
import AIAnalysisModal from '../AIAnalysisModal'
import JobDetailModal from '../JobDetailModal'
import CoverLetterModal from '../CoverLetterModal'
import EmailTemplatesModal from '../EmailTemplatesModal'
import CompanyBlacklistModal from '../CompanyBlacklist'
import JobComparisonModal from '../JobComparisonModal'
import WeeklyReportModal from '../WeeklyReportModal'
import ResumeMatcherModal from '../ResumeMatcherModal'
import SalaryNegotiationModal from '../SalaryNegotiationModal'
import CompanyResearch from '../CompanyResearch'
import WhatsNewModal from '../WhatsNewModal'
import ShareJobModal from '../organization/ShareJobModal'

function ModalsContainer({
  modals,
  jobs,
  stats,
  handlers,
  comparison
}) {
  const { isDark } = useTheme()
  const {
    isAddModalOpen,
    deleteConfirm,
    aiAnalysis,
    jobDetail,
    coverLetter,
    emailTemplates,
    blacklistModal,
    comparisonModal,
    weeklyReportModal,
    resumeMatcher,
    salaryNegotiation,
    companyResearch,
    shareJobModal,
    closeAddModal,
    closeDeleteConfirm,
    closeAiAnalysis,
    closeJobDetail,
    closeCoverLetter,
    closeEmailTemplates,
    closeBlacklistModal,
    closeComparisonModal,
    closeWeeklyReportModal,
    closeResumeMatcher,
    closeSalaryNegotiation,
    closeCompanyResearch,
    closeShareJob,
  } = modals

  const {
    handleAddJob,
    handleDeleteJob,
    handleUpdateJob,
    updateBlacklist,
  } = handlers

  return (
    <>
      {/* Add Job Modal */}
      <AddJobModal
        isOpen={isAddModalOpen}
        onClose={closeAddModal}
        onAdd={handleAddJob}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteConfirm.isOpen}
        job={deleteConfirm.job}
        onConfirm={(id) => {
          closeDeleteConfirm()
          handleDeleteJob(id)
        }}
        onCancel={closeDeleteConfirm}
      />

      {/* AI Analysis Modal */}
      <AIAnalysisModal
        isOpen={aiAnalysis.isOpen}
        job={aiAnalysis.job}
        onClose={closeAiAnalysis}
      />

      {/* Job Detail Modal */}
      <JobDetailModal
        isOpen={jobDetail.isOpen}
        job={jobDetail.job}
        onClose={closeJobDetail}
        onUpdate={handleUpdateJob}
      />

      {/* Cover Letter Modal */}
      <CoverLetterModal
        isOpen={coverLetter.isOpen}
        job={coverLetter.job}
        onClose={closeCoverLetter}
      />

      {/* Email Templates Modal */}
      <EmailTemplatesModal
        isOpen={emailTemplates.isOpen}
        job={emailTemplates.job}
        onClose={closeEmailTemplates}
      />

      {/* Company Blacklist Modal */}
      <CompanyBlacklistModal
        isOpen={blacklistModal}
        onClose={closeBlacklistModal}
        onUpdate={updateBlacklist}
      />

      {/* Job Comparison Modal */}
      <JobComparisonModal
        isOpen={comparisonModal.isOpen}
        jobs={comparisonModal.jobs}
        onClose={() => {
          closeComparisonModal()
          comparison?.clearComparison()
        }}
      />

      {/* Weekly Report Modal */}
      <WeeklyReportModal
        isOpen={weeklyReportModal}
        jobs={jobs}
        stats={stats}
        onClose={closeWeeklyReportModal}
      />

      {/* Resume Matcher Modal */}
      <ResumeMatcherModal
        isOpen={resumeMatcher.isOpen}
        job={resumeMatcher.job}
        onClose={closeResumeMatcher}
      />

      {/* Salary Negotiation Modal */}
      <SalaryNegotiationModal
        isOpen={salaryNegotiation.isOpen}
        job={salaryNegotiation.job}
        onClose={closeSalaryNegotiation}
      />

      {/* Company Research Modal */}
      <CompanyResearch
        isOpen={companyResearch.isOpen}
        companyName={companyResearch.companyName}
        job={companyResearch.job}
        onClose={closeCompanyResearch}
      />

      {/* What's New Modal - Shows on version update */}
      <WhatsNewModal />

      {/* Share Job Modal */}
      <ShareJobModal
        isOpen={shareJobModal.isOpen}
        job={shareJobModal.job}
        onClose={closeShareJob}
      />

      {/* Comparison Limit Alert */}
      <AnimatePresence>
        {comparison?.comparisonLimitAlert && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 ${
              isDark ? 'bg-dark-800 border border-neon-orange/30' : 'bg-white border border-orange-200 shadow-xl'
            }`}
          >
            <span className="text-xl">⚠️</span>
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Maximum 4 jobs
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                You can only compare up to 4 jobs at a time
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default ModalsContainer
