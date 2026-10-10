import { useStandaloneRouting } from '@crm/core'
import DealsApp from './DealsApp'

export default function App() {
  const routing = useStandaloneRouting()
  return <DealsApp {...routing} />
}
