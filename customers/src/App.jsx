import { useStandaloneRouting } from '@crm/core'
import CustomersApp from './CustomersApp'

export default function App() {
  const routing = useStandaloneRouting()
  return (
    <div style={{ padding: 24 }}>
      <CustomersApp {...routing} />
    </div>
  )
}
