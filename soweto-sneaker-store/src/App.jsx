import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Cart from './Cart'
import { AuthProvider, useAuth } from './AuthContext'
import AuthModal from './AuthModal'
import Orders from './Orders'
import './App.css'

// ============================================================
// 👇 EDIT THIS TO CONTROL WHICH COLOURS / SIZES EACH SHOE HAS
// ============================================================
const VARIANT_RULES = {
  "Nike Air Force 1 '07": {
    White: ["6","7","8","9","10","11"],
    Black: ["7","8","9","10"],
    Red: ["8","9"],
    Grey: ["6","7","8"],
  },
  "Adidas Samba OG": {
    White: ["6","7","8","9","10"],
    Black: ["6","7","8","9","10","11"],
    Green: ["7","8","9"],
  },
  "New Balance 550": {
    White: ["6","7","8","9","10","11"],
    Grey: ["8","9","10"],
    Green: ["7","8"],
  },
}

const ALL_COLORS = ['White', 'Black', 'Red', 'Grey', 'Green', 'Blue']
const COLOR_HEX = {
  White: '#ffffff', Black: '#111111', Red: '#DE3831',
  Grey: '#9E9E9E', Green: '#2E7D32', Blue: '#1565C0'
}
const DEFAULT_VARIANTS = {
  White: ["6","7","8","9","10","11"],
  Black: ["7","8","9","10"],
  Red: ["8","9"],
}

function getVariants(product) {
  if (product.variants && typeof product.variants === 'object') return product.variants
  return VARIANT_RULES[product.name] || DEFAULT_VARIANTS
}

// Helper to format Rands correctly - price in DB is already Rands, NOT cents
function formatPrice(price) {
  return 'R' + Number(price || 0).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function ProductCard({ product, onAdd }) {
  const variants = getVariants(product)
  const availableColors = Object.keys(variants)
  const [selectedColor, setSelectedColor] = useState(availableColors[0])
  const [selectedSize, setSelectedSize] = useState(null)

  const allSizes = ["6","7","8","9","10","11"]
  const sizesForSelectedColor = variants[selectedColor] || []

  function handleColorChange(color) {
    setSelectedColor(color)
    if (!variants[color]?.includes(selectedSize)) setSelectedSize(null)
  }

  const isSizeAvailable = (size) => sizesForSelectedColor.includes(size)

  return (
    <div className="card" style={{ background: 'white', borderRadius: 16, padding: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
      {product.image_url ? <img src={product.image_url} alt={product.name} style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 12 }} /> : <div style={{ fontSize: 60, textAlign: 'center' }}>👟</div>}
      <h3 style={{ margin: '10px 0 4px', fontSize: 16 }}>{product.name}</h3>
      <p style={{ margin: 0, color: '#666', fontSize: 13 }}>{product.brand} • ⭐ {product.rating} ({product.reviews})</p>
      <p style={{ fontSize: 13, color: '#444' }}>{product.description}</p>
      <p style={{ fontWeight: 800, fontSize: 18 }}>{formatPrice(product.price)}</p>

      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, textAlign: 'left' }}>Colour: {selectedColor}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        {ALL_COLORS.map(c => {
          const isAvailable = !!variants[c]
          const isSelected = selectedColor === c
          return (
            <button
              key={c}
              disabled={!isAvailable}
              onClick={() => handleColorChange(c)}
              title={isAvailable ? c : `${c} - Not available`}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '6px 8px', borderRadius: 20,
                border: isSelected ? '2px solid #111' : '1px solid #ddd',
                background: !isAvailable ? '#eee' : isSelected ? '#111' : 'white',
                color: !isAvailable ? '#aaa' : isSelected ? 'white' : '#111',
                fontSize: 12, cursor: !isAvailable ? 'not-allowed' : 'pointer',
                opacity: !isAvailable ? 0.5 : 1,
                textDecoration: !isAvailable ? 'line-through' : 'none'
              }}
            >
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: COLOR_HEX[c] || '#ddd', border: '1px solid #ccc', display: 'inline-block', opacity: !isAvailable ? 0.4 : 1 }} />
              {c}
            </button>
          )
        })}
      </div>

      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4, textAlign: 'left' }}>Select Size (UK): <span style={{ fontWeight: 400, color: '#777' }}>for {selectedColor}</span></div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
        {allSizes.map(size => {
          const available = isSizeAvailable(size)
          const isSelected = selectedSize === size
          return (
            <button
              key={size}
              disabled={!available}
              onClick={() => setSelectedSize(size)}
              style={{
                padding: '8px 10px', borderRadius: 8,
                border: isSelected ? '2px solid #0BA4DB' : '1px solid #ddd',
                background: !available ? '#eee' : isSelected ? '#e6f7ff' : 'white',
                color: !available ? '#aaa' : '#111',
                cursor: !available ? 'not-allowed' : 'pointer',
                textDecoration: !available ? 'line-through' : 'none',
                fontWeight: 700,
                opacity: !available ? 0.6 : 1
              }}
            >
              UK {size}
            </button>
          )
        })}
      </div>
      <div style={{ fontSize: 11, color: '#777', marginBottom: 8, textAlign: 'left', minHeight: 14 }}>
        {selectedSize
          ? `✅ ${product.name} - ${selectedColor} / UK ${selectedSize} in stock`
          : `Tap a size - greyed out = not available in ${selectedColor}`
        }
      </div>

      <button onClick={() => {
        if (!selectedSize) { alert('Please select a size first!'); return }
        onAdd({ ...product, name: product.name, price: product.price, imageUrl: product.image_url, size: selectedSize, color: selectedColor, cartId: Date.now() + Math.random() })
        setSelectedSize(null)
      }} style={{ width: '100%', padding: 12, background: '#111', color: 'white', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>Add to Cart</button>
    </div>
  )
}

function App() {
  const { user, logout } = useAuth()
  const [cart, setCart] = useState([])
  const [brand, setBrand] = useState('All')
  const [search, setSearch] = useState('')
  const [showAuth, setShowAuth] = useState(false)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase.from('products').select('*').order('id')
      if (error) console.log(error)
      if (data) setProducts(data)
      setLoading(false)
    }
    load()
  }, [])

  const filtered = products.filter(p => (brand === 'All' || p.brand === brand) && p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="app" style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
      <h1 style={{ textAlign: 'center' }}>👟 Soweto Kicks</h1>
      <p style={{ textAlign: 'center', color: '#666', marginTop: -8 }}>Authentic sneakers • Soweto • Live from Supabase 🚀</p>
      <div style={{display:'flex', gap:8, justifyContent:'center', marginBottom:12, flexWrap:'wrap', alignItems:'center'}}>
        {user ? <><span>Hi, {user.name || user.email} {user.isAdmin && '👑 Admin'}</span><button onClick={logout} style={{padding:'8px 14px', borderRadius:8, border:'1px solid #ddd', background:'white', cursor:'pointer'}}>Logout</button></> : <button onClick={() => setShowAuth(true)} style={{padding:'10px 18px', borderRadius:10, background:'#111', color:'white', border:'none', fontWeight:700, cursor:'pointer'}}>Login / Register</button>}
      </div>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      <input placeholder="Search sneakers..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid #ddd', marginBottom: 12, boxSizing: 'border-box' }} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16, justifyContent: 'center' }}>
        {['All', 'Nike', 'Adidas', 'Puma', 'New Balance', 'Vans', 'Converse'].map(b => (
          <button key={b} onClick={() => setBrand(b)} style={{ padding: '8px 14px', borderRadius: 20, border: brand === b ? '2px solid #111' : '1px solid #ddd', background: brand === b ? '#111' : 'white', color: brand === b ? 'white' : '#111', cursor: 'pointer' }}>{b}</button>
        ))}
      </div>
      {loading && <p style={{textAlign:'center'}}>Loading sneakers from Supabase... ⏳</p>}
      {!loading && products.length === 0 && <p style={{textAlign:'center', color:'red'}}>No products found. Check Supabase RLS policies.</p>}
      <div className="products">
        {filtered.map(p => <ProductCard key={p.id} product={p} onAdd={(item) => setCart([...cart, item])} />)}
      </div>
      <Cart items={cart} onRemove={(id) => setCart(cart.filter(i => i.cartId !== id))} onClear={() => setCart([])} />
      <Orders />
    </div>
  )
}

function AppWrapper() {
  return <AuthProvider><App /></AuthProvider>
}
export default AppWrapper