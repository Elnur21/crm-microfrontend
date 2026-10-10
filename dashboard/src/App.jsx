import { useStandaloneRouting } from '@crm/core'
import DashboardApp from './DashboardApp'

export default function App() {
  const routing = useStandaloneRouting()
  return (
    <div style={{ padding: 24 }}>
      <DashboardApp {...routing} />
    </div>
  )
}
