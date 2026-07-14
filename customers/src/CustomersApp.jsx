import { useMemo, useState } from 'react'
import { CUSTOMERS, STAGES, STAGE_BADGE_CLASS } from './constants/customers'

export default function CustomersApp() {
  const [customers, setCustomers] = useState(CUSTOMERS)
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')
  const [stageFilter, setStageFilter] = useState('All')

  function addCustomer(e) {
    e.preventDefault()
    if (!name.trim()) return
    setCustomers((prev) => [
      ...prev,
      { id: Date.now(), name: name.trim(), email: '', stage: 'Lead' },
    ])
    setName('')
  }

  function removeCustomer(id) {
    setCustomers((prev) => prev.filter((c) => c.id !== id))
  }

  function changeStage(id, stage) {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, stage } : c)))
  }

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const matchesQuery = c.name.toLowerCase().includes(query.toLowerCase())
      const matchesStage = stageFilter === 'All' || c.stage === stageFilter
      return matchesQuery && matchesStage
    })
  }, [customers, query, stageFilter])

  return (
    <div>
      <h2>Customers</h2>

      <div className="toolbar">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name..."
        />
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="All">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <form onSubmit={addCustomer} style={{ display: 'flex', gap: 8 }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New customer name"
          />
          <button type="submit" className="btn btn-primary">Add</button>
        </form>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No customers match your filters.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Stage</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email || '—'}</td>
                  <td>
                    <select
                      value={c.stage}
                      onChange={(e) => changeStage(c.id, e.target.value)}
                      className={STAGE_BADGE_CLASS[c.stage]}
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button className="btn btn-danger" onClick={() => removeCustomer(c.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
