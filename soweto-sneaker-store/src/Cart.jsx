import { useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from './supabaseClient'

function formatPrice(price) {
  return 'R' + Number(price || 0).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const PAYSTACK_PUBLIC_KEY = 'pk_test_ce4ccc10d6f36090ed768e356d45a5a0fe71284d'

function Cart({ items, onRemove, onClear }) {
  const { user } = useAuth()
  const [showCheckout, setShowCheckout] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [payment, setPayment] = useState('Paystack - Card')
  const [orderPlaced, setOrderPlaced] = useState(null)
  const [paying, setPaying] = useState(false)

  const total = items.reduce((sum, item) => sum + Number(item.price || 0), 0)

  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v1/inline.js'
    script.async = true
    document.body.appendChild(script)
  }, [])

  async function saveOrder(paymentRef) {
    const orderId = 'SK-' + Math.floor(10000 + Math.random() * 90000)
    const order = {
      id: orderId,
      customer: name,
      phone,
      address,
      payment,
      paystackRef: paymentRef || 'CASH',
      total,
      items: items.map(i => `${i.name} - ${i.color} / UK ${i.size} - ${formatPrice(i.price)}`).join('\n'),
      date: new Date().toLocaleString(),
      status: paymentRef ? 'Paid - Paystack' : 'Pending - COD'
    }

    // 1. Save to localStorage (backup)
    const old = JSON.parse(localStorage.getItem('soweto_orders') || '[]')
    old.push(order)
    localStorage.setItem('soweto_orders', JSON.stringify(old))

    // 2. Save to SUPABASE - orders table
    const { data, error } = await supabase.from('orders').insert([{
      id: order.id,
      customer_name: order.customer,
      phone: order.phone,
      address: order.address,
      payment: order.payment,
      paystack_ref: order.paystackRef,
      total: order.total,
      items: order.items,
      status: order.status,
      date: order.date
    }]).select()

    if (error) {
      console.log('❌ SUPABASE ERROR:', error)
      alert('Order saved locally but Supabase failed: ' + error.message)
    } else {
      console.log('✅ Saved to Supabase!', data)
      // 3. Save each shoe to order_items
      const itemsToSave = items.map(i => ({
        order_id: orderId,
        product_name: i.name,
        color: i.color,
        size: String(i.size),
        price: i.price,
        quantity: 1
      }))
      const { error: itemsError } = await supabase.from('order_items').insert(itemsToSave)
      if (itemsError) console.log('order_items error:', itemsError)
      else console.log('✅ Saved order_items!')
    }

    setOrderPlaced(order)
    onClear()
    setShowCheckout(false)
    setPaying(false)
  }

  function payWithPaystack() {
    if (!name || !phone || !address) { alert('Please fill in Name, Phone and Address'); return }
    if (!window.PaystackPop) { alert('Paystack is still loading, wait 2 seconds and try again'); return }
    if (PAYSTACK_PUBLIC_KEY.includes('XXX')) { alert('Paste your Paystack Test Public Key in Cart.jsx first!'); return }

    setPaying(true)
    const handler = window.PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY,
      email: user?.email || 'customer@sowetokicks.co.za',
      amount: Math.round(total * 100),
      currency: 'ZAR',
      ref: 'SK-' + Math.floor(Math.random() * 1000000000),
      metadata: { custom_fields: [{ display_name: 'Customer', variable_name: 'customer', value: name }, { display_name: 'Phone', variable_name: 'phone', value: phone }, { display_name: 'Address', variable_name: 'address', value: address }] },
      callback: function (response) {
        saveOrder(response.reference)
        alert('Payment Successful! Ref: ' + response.reference)
      },
      onClose: function () {
        setPaying(false)
        alert('Payment window closed - order not placed yet')
      }
    })
    handler.openIframe()
  }

  function placeOrder() {
    if (!name || !phone || !address) { alert('Please fill in Name, Phone and Address'); return }
    if (payment === 'Paystack - Card') {
      payWithPaystack()
    } else {
      saveOrder(null)
    }
  }

  if (orderPlaced) {
    return (
      <div style={{ marginTop: 24, padding: 20, background: 'white', borderRadius: 16, textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
        <h2>✅ Order Placed!</h2>
        <p>Order ID: <b>{orderPlaced.id}</b></p>
        <p style={{ fontSize: 13, color: '#666' }}>{orderPlaced.payment} {orderPlaced.paystackRef !== 'CASH' && <>• Paystack Ref: {orderPlaced.paystackRef}</>}</p>
        <p>Total: <b>{formatPrice(orderPlaced.total)}</b></p>
        <button onClick={() => setOrderPlaced(null)} style={{ padding: 12, borderRadius: 10, border: 'none', background: '#111', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Continue Shopping</button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div style={{ marginTop: 24, padding: 16, background: 'white', borderRadius: 16, textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
        <h2 style={{ margin: 0 }}>🛒 Your Cart</h2>
        <p style={{ color: '#777' }}>Your cart is empty - add some kicks!</p>
      </div>
    )
  }

  return (
    <div style={{ marginTop: 24, padding: 16, background: 'white', borderRadius: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
      <h2 style={{ margin: '0 0 12px' }}>🛒 Your Cart ({items.length})</h2>
      {items.map(item => (
        <div key={item.cartId} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #eee' }}>
          {item.imageUrl ? <img src={item.imageUrl} alt={item.name} style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 10 }} /> : <div style={{ fontSize: 32 }}>👟</div>}
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
            <div style={{ fontSize: 12, color: '#666' }}>{item.color} • UK {item.size}</div>
          </div>
          <div style={{ fontWeight: 800 }}>{formatPrice(item.price)}</div>
          <button onClick={() => onRemove(item.cartId)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ddd', background: 'white', cursor: 'pointer' }}>❌</button>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
        <span style={{ fontWeight: 700, fontSize: 16 }}>Total:</span>
        <span style={{ fontWeight: 800, fontSize: 20 }}>{formatPrice(total)}</span>
      </div>
      <p style={{ fontSize: 12, color: '#666', margin: '4px 0 12px' }}>Free Delivery in Soweto • Secure payment via Paystack</p>

      {!showCheckout ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClear} style={{ flex: 1, padding: 12, borderRadius: 10, border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontWeight: 700 }}>Clear Cart</button>
          <button onClick={() => {
            if (!user) { alert('Please Login / Register first to checkout!'); return }
            setName(user?.name || '')
            setShowCheckout(true)
          }} style={{ flex: 2, padding: 12, borderRadius: 10, border: 'none', background: '#111', color: 'white', cursor: 'pointer', fontWeight: 700 }}>Checkout • {formatPrice(total)}</button>
        </div>
      ) : (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, background: '#f9f9f9', padding: 12, borderRadius: 12 }}>
          <b>Delivery Details</b>
          <input placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
          <input placeholder="Phone / WhatsApp" value={phone} onChange={e => setPhone(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
          <input placeholder="Delivery Address e.g. 123 Vilakazi St, Soweto" value={address} onChange={e => setAddress(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setPayment('Paystack - Card')} style={{ flex: 1, padding: 10, borderRadius: 8, border: payment === 'Paystack - Card' ? '2px solid #0BA4DB' : '1px solid #ddd', background: payment === 'Paystack - Card' ? '#e6f7ff' : 'white', cursor: 'pointer', fontWeight: 700 }}>💳 Paystack - Card</button>
            <button onClick={() => setPayment('Cash on Delivery')} style={{ flex: 1, padding: 10, borderRadius: 8, border: payment === 'Cash on Delivery' ? '2px solid #111' : '1px solid #ddd', background: payment === 'Cash on Delivery' ? '#e6f7ff' : 'white', cursor: 'pointer', fontWeight: 700 }}>💵 Cash on Delivery</button>
          </div>
          <button onClick={placeOrder} disabled={paying} style={{ padding: 12, borderRadius: 10, border: 'none', background: '#0BA4DB', color: 'white', fontWeight: 700, cursor: 'pointer' }}>{paying ? 'Opening Paystack...' : payment === 'Paystack - Card' ? `Pay ${formatPrice(total)} with Paystack 💳` : `Place Order • ${formatPrice(total)}`}</button>
          <button onClick={() => setShowCheckout(false)} style={{ padding: 8, border: 'none', background: 'none', cursor: 'pointer', color: '#666' }}>Cancel</button>
          <p style={{ fontSize: 11, color: '#888', textAlign: 'center', margin: 0 }}>Demo Test Card: 4084 0840 8408 4081 • Any future date • CVV 408 • OTP 123456</p>
        </div>
      )}
    </div>
  )
}

export default Cart