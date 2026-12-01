import { useState, useEffect } from 'react'
import { useAuth } from './AuthContext'

function formatPrice(price) {
  return 'R' + Number(price || 0).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])

  function loadOrders() {
    const saved = JSON.parse(localStorage.getItem('soweto_orders') || '[]')
    setOrders(saved)
  }

  useEffect(() => {
    loadOrders()
    // Refresh every 2 seconds so new orders appear without refresh
    const interval = setInterval(loadOrders, 2000)
    window.addEventListener('storage', loadOrders)
    return () => {
      clearInterval(interval)
      window.removeEventListener('storage', loadOrders)
    }
  }, [])

  function updateStatus(orderId, newStatus) {
    const saved = JSON.parse(localStorage.getItem('soweto_orders') || '[]')
    const updated = saved.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
    localStorage.setItem('soweto_orders', JSON.stringify(updated))
    setOrders(updated)
  }

  function deleteOrder(orderId) {
    if (!confirm('Delete this order?')) return
    const saved = JSON.parse(localStorage.getItem('soweto_orders') || '[]')
    const updated = saved.filter(o => o.id !== orderId)
    localStorage.setItem('soweto_orders', JSON.stringify(updated))
    setOrders(updated)
  }

  if (!user) {
    return (
      <div style={{ marginTop: 24, padding: 16, background: 'white', borderRadius: 16, textAlign: 'center' }}>
        <h2>📦 My Orders</h2>
        <p style={{ color: '#777' }}>Login to see your orders</p>
      </div>
    )
  }

  // Admin sees ALL orders, Customer sees only their own orders
  const visibleOrders = user.isAdmin ? orders : orders.filter(o => o.customer === user.name)

  return (
    <div style={{ marginTop: 24, padding: 16, background: 'white', borderRadius: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
      <h2 style={{ margin: '0 0 4px', textAlign: 'center' }}>{user.isAdmin ? '👑 Admin Dashboard - All Orders' : '📦 My Orders'} ({visibleOrders.length})</h2>
      {user.isAdmin && <p style={{ textAlign: 'center', color: '#666', fontSize: 12, margin: '0 0 12px' }}>You can change status: Pending → Shipped → Delivered</p>}

      {visibleOrders.length === 0 && <p style={{ textAlign: 'center', color: '#777' }}>No orders yet. Place a test order to see it here.</p>}

      {[...visibleOrders].reverse().map(order => (
        <div key={order.id} style={{ border: '1px solid #eee', borderRadius: 12, padding: 12, marginBottom: 10, textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <b>{order.id}</b>
            <span style={{ padding: '4px 8px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: order.status?.includes('Paid') ? '#e6f7ff' : order.status === 'Delivered' ? '#e6ffe6' : order.status === 'Shipped' ? '#fff3cd' : '#f0f0f0' }}>{order.status}</span>
          </div>
          <div style={{ fontSize: 13, color: '#444', marginTop: 6, whiteSpace: 'pre-line' }}>{order.items}</div>
          <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
            Customer: {order.customer} • {order.phone}<br />
            Address: {order.address}<br />
            Payment: {order.payment} {order.paystackRef && order.paystackRef !== 'CASH' ? `• Ref: ${order.paystackRef}` : ''}<br />
            Date: {order.date}
          </div>
          <div style={{ fontWeight: 800, marginTop: 6 }}>Total: {formatPrice(order.total)}</div>

          {user.isAdmin && (
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <button onClick={() => updateStatus(order.id, 'Shipped')} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', background: '#fff3cd', cursor: 'pointer', fontWeight: 700 }}>📦 Mark Shipped</button>
              <button onClick={() => updateStatus(order.id, 'Delivered')} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', background: '#e6ffe6', cursor: 'pointer', fontWeight: 700 }}>✅ Mark Delivered</button>
              <button onClick={() => deleteOrder(order.id)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', background: 'white', cursor: 'pointer' }}>🗑️ Delete</button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default Orders