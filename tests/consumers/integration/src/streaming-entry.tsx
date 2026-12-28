import { hydrateRoot } from 'react-dom/client'

import { StreamingRoot } from './StreamingRoot'

hydrateRoot(document.querySelector('#root')!, <StreamingRoot />)
