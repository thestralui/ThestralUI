import * as ReactDOM from 'react-dom'

// Keep an explicit reference to the shared React DOM external in island builds.
export const createPortal: typeof ReactDOM.createPortal = ReactDOM.createPortal
export const flushSync: typeof ReactDOM.flushSync = ReactDOM.flushSync
