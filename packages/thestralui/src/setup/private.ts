import { installBindings } from './bindings'
import { installPlatformBindings } from './platform-bindings'
import { installHostBindings } from './host-bindings'
import { request } from './host-requests'

// Private UI consumers can import lower-level modules outside the public tree.
request([installBindings, installPlatformBindings, installHostBindings])
