import { supabase } from './supabaseClient'
import { useAuth } from './AuthContext'

function Checkout({ totalCents, items, onClear }) {
  const { user } = useAuth()
  if (items.length === 0) return null

  async function saveToSupabase(orderId) {
    const { error } = await supabase.from('orders').insert({
      id: orderId,
      customer_name: user?.name || user?.full_name || 'Guest',
      customer_email: user?.email || 'guest@test.co.za',
      total: totalCents,
      status: 'Pending',
      paystack_ref: orderId
    })
    if (error) console.log('Order error:', error)
    const itemsToInsert = items.map(i => ({ order_id: orderId, product_name: i.name, size: String(i.size), color: i.color, price: i.price, image_url: i.imageUrl }))
    await supabase.from('order_items').insert(itemsToInsert)
  }

  function handleCheckout() {
    const TEST_PUBLIC_KEY = "pk_test_PASTE_YOUR_TEST_KEY_HERE"

    // WhatsApp fallback if no key yet
    if (TEST_PUBLIC_KEY.includes("PASTE")) {
      const orderId = 'SK-' + Date.now()
      saveToSupabase(orderId).then(() => {
        const message = `Hi Soweto Kicks! Order ${orderId}:\n\n${items.map(i => `- ${i.name} UK ${i.size} - R${(i.price/100).toFixed(2)}`).join('\n')}\n\nTotal: R${(totalCents/100).toFixed(2)}`
        window.open(`https://wa.me/27600000000?text=${encodeURIComponent(message)}`, '_blank')
        alert(`Order saved to Supabase! ID: ${orderId}`)
        onClear()
        window.location.reload()
      })
      return
    }

    if (!window.PaystackPop) {
      const s = document.createElement('script')
      s.src = 'https://js.paystack.co/v1/inline.js'
      s.onload = () => openPaystack()
      document.body.appendChild(s)
    } else openPaystack()

    function openPaystack() {
      const handler = window.PaystackPop.setup({
        key: TEST_PUBLIC_KEY,
        email: user?.email || 'test@sowetokicks.co.za',
        amount: totalCents,
        currency: 'ZAR',
        ref: 'SK-' + Date.now(),
        callback: async function(response) {
          await saveToSupabase(response.reference)
          alert(`✅ Order Placed! ID: ${response.reference}\nSaved to Supabase!`)
          onClear()
          window.location.reload()
        },
        onClose: function() { alert('Checkout closed') }
      })
      handler.openIframe()
    }
  }

  return (
    <div style={{ marginTop: 16, textAlign: 'center' }}>
      <button onClick={handleCheckout} style={{ background: '#0BA4DB', color: 'white', padding: '14px 22px', borderRadius: 12, border: 'none', fontWeight: 800, fontSize: 16, width: '100%', cursor: 'pointer' }}>
        💳 Checkout - R{(totalCents/100).toFixed(2)} (TEST MODE)
      </button>
      <p style={{ fontSize: 11, color: '#777', marginTop: 6 }}>Test Card: 4242 4242 4242 4242 • Saved to Supabase</p>
    </div>
  )
}
export default Checkout