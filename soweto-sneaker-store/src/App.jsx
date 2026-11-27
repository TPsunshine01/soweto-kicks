import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

const MY_WHATSAPP = "27658648433" // <-- PUT YOUR NUMBER HERE e.g. 27821234567

const products = [
  { id: 1, name: "Nike Air Force 1 '07 White", price: 1999, tag: "BESTSELLER", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500", sizes: [6,7,8,9,10] },
  { id: 2, name: "Nike Air Jordan 1 Retro High", price: 3499, tag: "LIMITED", img: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500", sizes: [7,8,9,10,11] },
  { id: 3, name: "Adidas Samba OG White", price: 1799, tag: "TRENDING", img: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=500", sizes: [6,7,8,9] },
  { id: 4, name: "New Balance 550 White", price: 2199, tag: "NEW", img: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=500", sizes: [7,8,9,10] },
  { id: 5, name: "Nike Dunk Low Panda", price: 2499, tag: "HOT", img: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=500", sizes: [6,7,8,9,10,11] },
  { id: 6, name: "Converse Chuck Taylor High", price: 1299, tag: "CLASSIC", img: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500", sizes: [6,7,8,9,10] },
  { id: 7, name: "Nike Air Max 90", price: 2299, tag: "NEW", img: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=500", sizes: [7,8,9,10] },
  { id: 8, name: "Adidas Forum Low", price: 1899, tag: "BESTSELLER", img: "https://images.unsplash.com/photo-1605348532760-6753d2c43329?w=500", sizes: [6,7,8,9] },
  { id: 9, name: "Nike Air Jordan 4 Retro", price: 3999, tag: "LIMITED", img: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500", sizes: [7,8,9,10,11] },
  { id: 10, name: "Puma RS-X", price: 1699, tag: "HOT", img: "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=500", sizes: [6,7,8,9,10] },
]

export default function App() {
  const [cart, setCart] = useState([])
  const [showCart, setShowCart] = useState(false)
  const [search, setSearch] = useState("")
  const [selectedSizes, setSelectedSizes] = useState({})
  const [page, setPage] = useState("home") // home | track | admin | profile
  const [trackCode, setTrackCode] = useState("")
  const [trackResult, setTrackResult] = useState(null)
  const [adminOrders, setAdminOrders] = useState([])
  const [loading, setLoading] = useState(false)

  // AUTH STATE
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [isLogin, setIsLogin] = useState(true)
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", phone: "", address: "" })
  const [myOrders, setMyOrders] = useState([])

  // CHECKOUT FORM
  const [checkout, setCheckout] = useState({ name: "", phone: "", address: "" })
  const [lastOrderCode, setLastOrderCode] = useState("")

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user || null))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (user) fetchProfile()
  }, [user])

  async function fetchProfile() {
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    if (data) {
      setProfile(data)
      setCheckout({ name: data.full_name || "", phone: data.phone || "", address: data.address || "" })
      // fetch my orders
      const { data: orders } = await supabase.from('orders').select('*, order_items(*)').eq('customer_phone', data.phone).order('created_at', { ascending: false })
      setMyOrders(orders || [])
    }
  }

  async function handleAuth(e) {
    e.preventDefault()
    setLoading(true)
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: authForm.email, password: authForm.password })
        if (error) throw error
        alert("Welcome back! 👟")
      } else {
        const { data, error } = await supabase.auth.signUp({ email: authForm.email, password: authForm.password })
        if (error) throw error
        if (data.user) {
          await supabase.from('profiles').insert({ id: data.user.id, full_name: authForm.name, phone: authForm.phone, address: authForm.address })
        }
        alert("Account created! You can now login. 👟")
        setIsLogin(true)
      }
      setShowAuth(false)
    } catch (err) { alert(err.message) }
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null); setProfile(null); setMyOrders([]); setPage("home")
  }

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))

  function addToCart(p) {
    const size = selectedSizes[p.id]
    if (!size) return alert("Please select a size first 👟")
    setCart([...cart, { ...p, size, cartId: Date.now() }])
  }

  async function placeOrder() {
    if (!checkout.name || !checkout.phone || !checkout.address) return alert("Please fill Name, Phone & Address")
    if (cart.length === 0) return alert("Cart is empty")
    setLoading(true)
    const code = "SK-" + Math.floor(10000 + Math.random() * 90000)
    const total = cart.reduce((s, i) => s + i.price, 0)
    try {
      const { data: order, error } = await supabase.from('orders').insert({
        order_code: code, customer_name: checkout.name, customer_phone: checkout.phone,
        customer_address: checkout.address, total: total, status: 'Ordered', user_id: user?.id || null
      }).select().single()
      if (error) throw error
      const items = cart.map(i => ({ order_id: order.id, product_name: i.name, size: i.size, price: i.price, image: i.img }))
      const { error: itemError } = await supabase.from('order_items').insert(items)
      if (itemError) throw itemError
      // Update profile if logged in
      if (user && profile) {
        await supabase.from('profiles').update({ full_name: checkout.name, phone: checkout.phone, address: checkout.address }).eq('id', user.id)
      }
      setLastOrderCode(code)
      setCart([])
      const msg = `Hi Soweto Kicks! New Order ${code}%0AName: ${checkout.name}%0APhone: ${checkout.phone}%0AAddress: ${checkout.address}%0ATotal: R${total}%0AItems: ${cart.map(i => `${i.name} Size ${i.size}`).join(', ')}`
      window.open(`https://wa.me/${MY_WHATSAPP}?text=${msg}`, '_blank')
      if (user) fetchProfile()
    } catch (err) { alert("Error: " + err.message) }
    setLoading(false)
  }

  async function trackOrder() {
    if (!trackCode) return alert("Enter order code")
    const { data, error } = await supabase.from('orders').select('*, order_items(*)').eq('order_code', trackCode.toUpperCase().trim()).single()
    if (error || !data) return alert("Order not found. Check code e.g. SK-51234")
    setTrackResult(data)
  }

  async function loadAdmin() {
    const { data } = await supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false })
    setAdminOrders(data || [])
  }

  async function updateStatus(id, status) {
    await supabase.from('orders').update({ status }).eq('id', id)
    loadAdmin()
    alert(`Order updated to ${status}`)
  }

  const total = cart.reduce((s, i) => s + i.price, 0)
  const steps = ["Ordered", "Packed", "Shipped", "Delivered"]

  return (
    <div className="app">
      <header className="header">
        <h2 onClick={() => setPage("home")} style={{ cursor: 'pointer' }}>👟 Soweto Kicks</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="nav-btn" onClick={() => setPage("track")}>📦 Track Order</button>
          <button className="nav-btn" onClick={() => setPage("admin")}>🔐 Admin</button>
          {user ? (
            <>
              <button className="nav-btn" onClick={() => setPage("profile")}>👤 {profile?.full_name?.split(' ')[0] || "Profile"}</button>
              <button className="nav-btn" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <button className="nav-btn" style={{ background: '#ffcc00' }} onClick={() => setShowAuth(true)}>Login / Register</button>
          )}
          <button className="cart-btn" onClick={() => setShowCart(true)}>🛒 Cart ({cart.length})</button>
        </div>
      </header>

      {page === "home" && (
        <>
          <div className="hero">
            <h1>🔥 Soweto's Hottest Kicks 🔥</h1>
            <p>Cash on Delivery • Free Delivery in Soweto • Order on WhatsApp</p>
            <input className="search-input" placeholder="🔍 Search Nike, Jordan, Adidas..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="products">
            {filtered.map(p => (
              <div key={p.id} className="card">
                <img src={p.img} className="shoe-img" alt={p.name} />
                <span className="tag">{p.tag}</span>
                <h3>{p.name}</h3>
                <p className="price">R{p.price}</p>
                <div className="sizes">Size: {p.sizes.map(s => (
                  <button key={s} className={`size-btn ${selectedSizes[p.id] === s ? 'selected' : ''}`} onClick={() => setSelectedSizes({ ...selectedSizes, [p.id]: s })}>{s}</button>
                ))}</div>
                <button onClick={() => addToCart(p)}>Add to Cart 🛒</button>
              </div>
            ))}
          </div>
          {filtered.length === 0 && <p className="no-results">No shoes found for "{search}" 😢</p>}
        </>
      )}

      {page === "profile" && user && (
        <div className="track-page">
          <h2>👤 My Profile</h2>
          <p style={{ margin: '10px 0' }}><b>{profile?.full_name}</b><br />{user.email}<br />{profile?.phone}<br />{profile?.address}</p>
          <h3 style={{ marginTop: 20 }}>My Orders ({myOrders.length})</h3>
          {myOrders.length === 0 && <p>No orders yet. Go shop! 👟</p>}
          {myOrders.map(o => (
            <div key={o.id} className="admin-order">
              <b>{o.order_code}</b> - R{o.total} - <span style={{ color: '#25D366', fontWeight: 'bold' }}>{o.status}</span><br />
              {o.order_items?.map((it, idx) => <span key={idx}>{it.product_name} Size {it.size} • </span>)}
              <br /><small>{new Date(o.created_at).toLocaleDateString()}</small>
            </div>
          ))}
        </div>
      )}

      {page === "track" && (
        <div className="track-page">
          <h2>📦 Track Your Order</h2>
          <div className="track-box">
            <input placeholder="Enter code e.g. SK-51234" value={trackCode} onChange={e => setTrackCode(e.target.value)} />
            <button onClick={trackOrder}>Search Order</button>
          </div>
          {trackResult && (
            <div className="track-result">
              <h3>{trackResult.order_code} - {trackResult.customer_name}</h3>
              <p>Status: <b>{trackResult.status}</b> • Total: R{trackResult.total}</p>
              <div className="progress">{steps.map(s => <span key={s} className={`step ${steps.indexOf(s) <= steps.indexOf(trackResult.status) ? 'done' : ''}`}>{s} {steps.indexOf(s) <= steps.indexOf(trackResult.status) ? '✅' : ''}</span>)}</div>
              {trackResult.order_items?.map((it, i) => <p key={i}>👟 {it.product_name} - Size {it.size} - R{it.price}</p>)}
            </div>
          )}
        </div>
      )}

      {page === "admin" && (
        <div className="track-page">
          <h2>🔐 Admin - All Orders</h2>
          <button className="nav-btn" style={{ background: '#ffcc00', margin: '10px 0' }} onClick={loadAdmin}>Load Orders</button>
          {adminOrders.map(o => (
            <div key={o.id} className="admin-order">
              <b>{o.order_code}</b> - {o.customer_name} - {o.customer_phone}<br />{o.customer_address}<br />Total: R{o.total} - Status: <b>{o.status}</b><br />
              {o.order_items?.map((it, i) => <span key={i}>{it.product_name} Size {it.size} • </span>)}<br />
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                {steps.map(s => <button key={s} className={o.status === s ? 'status-active' : ''} onClick={() => updateStatus(o.id, s)}>{s}</button>)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AUTH MODAL */}
      {showAuth && (
        <div className="cart-overlay" onClick={() => setShowAuth(false)}>
          <div className="cart-drawer" onClick={e => e.stopPropagation()}>
            <div className="cart-header"><h3>{isLogin ? "Login" : "Create Account"}</h3><button onClick={() => setShowAuth(false)}>✕</button></div>
            <form onSubmit={handleAuth} className="checkout-form">
              {!isLogin && (
                <>
                  <input placeholder="Full Name" value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })} required />
                  <input placeholder="Phone e.g. 0821234567" value={authForm.phone} onChange={e => setAuthForm({ ...authForm, phone: e.target.value })} required />
                  <input placeholder="Delivery Address" value={authForm.address} onChange={e => setAuthForm({ ...authForm, address: e.target.value })} required />
                </>
              )}
              <input placeholder="Email" type="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} required />
              <input placeholder="Password" type="password" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} required />
              <button className="checkout-btn" disabled={loading}>{loading ? "Please wait..." : (isLogin ? "Login" : "Create Account")}</button>
            </form>
            <p style={{ textAlign: 'center', marginTop: 15, cursor: 'pointer', color: '#111', fontWeight: 'bold' }} onClick={() => setIsLogin(!isLogin)}>
              {isLogin ? "No account? Click to Register →" : "Have account? Click to Login →"}
            </p>
          </div>
        </div>
      )}

      {/* CART */}
      {showCart && (
        <div className="cart-overlay" onClick={() => setShowCart(false)}>
          <div className="cart-drawer" onClick={e => e.stopPropagation()}>
            <div className="cart-header"><h3>Your Cart</h3><button onClick={() => setShowCart(false)}>✕</button></div>
            {cart.length === 0 && <p className="empty-cart">Cart is empty 😢<br />Add some heat! 🔥</p>}
            {cart.map(i => (
              <div key={i.cartId} className="cart-item">
                <img src={i.img} alt={i.name} />
                <div><b>{i.name}</b><br /><span className="cart-size">Size {i.size}</span><br />R{i.price}</div>
                <button onClick={() => setCart(cart.filter(c => c.cartId !== i.cartId))}>🗑️</button>
              </div>
            ))}
            {cart.length > 0 && (
              <div className="cart-total">
                {lastOrderCode && <div className="success-box">✅ Order {lastOrderCode} placed! Track it in Track Order.</div>}
                <h3>Total: R{total}</h3>
                <div className="checkout-form">
                  <input placeholder="Full Name" value={checkout.name} onChange={e => setCheckout({ ...checkout, name: e.target.value })} />
                  <input placeholder="Phone e.g. 0821234567" value={checkout.phone} onChange={e => setCheckout({ ...checkout, phone: e.target.value })} />
                  <input placeholder="Delivery Address e.g. 123 Vilakazi St, Soweto" value={checkout.address} onChange={e => setCheckout({ ...checkout, address: e.target.value })} />
                </div>
                {!user && <p style={{ fontSize: 13, marginTop: 10 }}>Tip: <span style={{ fontWeight: 'bold', cursor: 'pointer', color: '#111' }} onClick={() => { setShowCart(false); setShowAuth(true) }}>Login</span> to auto-fill your details next time!</p>}
                <button className="checkout-btn" onClick={placeOrder} disabled={loading}>{loading ? "Placing..." : "Place Order & Notify on WhatsApp 📲"}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}