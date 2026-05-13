import { useState, useCallback } from 'react'

export function useComparison() {
  const [selectedForComparison, setSelectedForComparison] = useState([])
  const [comparisonLimitAlert, setComparisonLimitAlert] = useState(false)

  const toggleComparison = useCallback((job) => {
    setSelectedForComparison(prev => {
      const exists = prev.find(j => j.id === job.id)
      if (exists) {
        return prev.filter(j => j.id !== job.id)
      }
      if (prev.length >= 4) {
        setComparisonLimitAlert(true)
        setTimeout(() => setComparisonLimitAlert(false), 3000)
        return prev // Max 4 jobs for comparison
      }
      return [...prev, job]
    })
  }, [])

  const clearComparison = useCallback(() => {
    setSelectedForComparison([])
  }, [])

  const isSelectedForComparison = useCallback((jobId) => {
    return selectedForComparison.some(j => j.id === jobId)
  }, [selectedForComparison])

  const canOpenComparison = selectedForComparison.length >= 2

  return {
    selectedForComparison,
    comparisonLimitAlert,
    toggleComparison,
    clearComparison,
    isSelectedForComparison,
    canOpenComparison,
  }
}
