import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const DeleteConfirmModal = ({ isOpen, job, onConfirm, onCancel }) => {
  const { isDark } = useTheme()

  if (!isOpen || !job) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className={`w-full max-w-sm rounded-xl p-6 border shadow-2xl ${
              isDark
                ? 'bg-dark-800 border-white/10'
                : 'bg-white border-black/10'
            }`}>
              {/* Warning Icon */}
              <div className="flex justify-center mb-4">
                <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-500">
                    <path d="M3 6h18"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    <line x1="10" y1="11" x2="10" y2="17"/>
                    <line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                </div>
              </div>

              {/* Title */}
              <h3 className={`text-lg font-semibold text-center mb-2 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}>
                Delete Job?
              </h3>

              {/* Message */}
              <p className={`text-sm text-center mb-2 ${
                isDark ? 'text-gray-400' : 'text-gray-500'
              }`}>
                Are you sure you want to delete this job?
              </p>

              {/* Job Info */}
              <div className={`p-3 rounded-lg mb-6 ${
                isDark ? 'bg-white/5' : 'bg-gray-50'
              }`}>
                <p className={`text-sm font-medium truncate ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  {job.title}
                </p>
                <p className={`text-xs truncate ${
                  isDark ? 'text-gray-500' : 'text-gray-500'
                }`}>
                  {job.company}
                </p>
              </div>

              {/* Warning */}
              <p className={`text-xs text-center mb-6 ${
                isDark ? 'text-gray-500' : 'text-gray-400'
              }`}>
                This action cannot be undone.
              </p>

              {/* Buttons */}
              <div className="flex gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onCancel}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white hover:bg-white/10 border border-white/10'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200 border border-gray-200'
                  }`}
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onConfirm(job.id)}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Delete
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default DeleteConfirmModal
