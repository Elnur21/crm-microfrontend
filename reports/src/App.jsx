import { useStandaloneRouting } from '@crm/core'
import ReportsApp from './ReportsApp'

export default function App() {
  const routing = useStandaloneRouting()
  return (
    <div style={{ padding: 24 }}>
      <ReportsApp {...routing} />
    </div>
  )
}
