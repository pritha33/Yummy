import { Link } from "react-router-dom";
export default function ProfilePage({user,logout,openAuth}) {
  if(!user)return <main className="profile-page"><div className="profile-card"><h2>Please sign in</h2><p>Sign in to view your Yummy account.</p><button className="primary-btn" onClick={()=>openAuth("customer","login")}>Sign In</button></div></main>;
  const delivery=user.role==="delivery";
  return <main className="profile-page"><div className="profile-card">
    <div className="profile-top"><span className="profile-avatar large">{(user.name||"Y").charAt(0).toUpperCase()}</span><div><span className="eyebrow">{delivery?"DELIVERY PARTNER ACCOUNT":user.role==="admin"?"ADMIN ACCOUNT":"CUSTOMER ACCOUNT"}</span><h1>{user.name}</h1><p>{user.email}</p></div></div>
    <div className="profile-details"><div><small>Account type</small><b>{delivery?"Delivery Partner":user.role==="admin"?"Admin":"Customer"}</b></div><div><small>Phone</small><b>{user.phone||"Not added"}</b></div>{delivery&&<div><small>Delivery vehicle</small><b>{user.vehicle||"Not added"}</b></div>}<div><small>Email status</small><b className="verified-label">✓ Verified</b></div></div>
    {delivery?<div className="profile-note"><h3>Delivery Partner Dashboard</h3><p>Your available orders, accepted deliveries and delivery history will appear here once the dispatch module is connected.</p></div>:<div className="profile-note"><h3>Your Yummy account</h3><p>Your order history, saved addresses, favourites and account settings will appear here.</p><Link to="/">Explore the menu →</Link></div>}
    <div className="profile-actions"><Link to="/" className="light-action">Back to Home</Link><button className="logout-btn" onClick={logout}>Sign Out</button></div>
  </div></main>;
}
