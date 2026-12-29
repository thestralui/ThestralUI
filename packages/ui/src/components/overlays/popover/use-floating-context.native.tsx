import React from 'react'

// Avoid bundling react-dom into native: https://github.com/roopism/thestralUI
export const useFloatingContext = () => React.useCallback(() => {}, [])
