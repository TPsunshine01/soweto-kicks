function Header({ cartCount, user, onLogin, onLogout, onShop, onTrack, onAdmin }) {
  return (
    <div className="header">
      <h1 onClick={onShop} style={{ cursor: 'pointer' }}>SOWETO SNEAKERS</h1>
      <div className="header-buttons">
        <button className="header-btn" onClick={onShop}>Shop</button>
        <button className="header-btn" onClick={onTrack}>Track Order 📍</button>
        <button className="header-btn" onClick={onAdmin}>Admin 👑</button>
        {user ? (
          <>
            <span>Hi, {user.name}</span>
            <button className="header-btn" onClick={onLogout}>Logout</button>
          </>
        ) : (
          <button className="header-btn" onClick={onLogin}>Login / Register</button>
        )}
        <span className="cart-badge">🛒 Cart: {cartCount}</span>
      </div>
    </div>
  )
}

export default Header