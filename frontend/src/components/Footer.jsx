import { Link } from "react-router-dom";
export default function Footer({ openAuth }) {
  return <footer className="footer">
    <div className="footer-main">
      <div className="footer-brand"><Link to="/" className="brand"><span className="brand-mark">Y</span><b>Yummy</b></Link><p>Delivering neighborhood warmth and handcrafted cafe delights straight to your doorstep.</p><div className="socials">◎　f　✉</div></div>
      <div><h4>Discover</h4><Link to="/about">About Us</Link><a href="#menu">Our Menu</a><a href="#menu">Special Combos</a><a href="#top">Locations & Pickup</a></div>
      <div><h4>Customer Care</h4><a href="#help">Help Center</a><a href="#refund">Refund Policy</a><a href="#terms">Terms & Conditions</a><a href="#privacy">Privacy Policy</a></div>
      <div><h4>Partner With Us</h4><button onClick={() => openAuth("delivery")}>Deliver with Yummy</button><a href="#partner">Franchise Inquiries</a><a href="#corporate">Corporate Catering</a><button className="admin-link" onClick={() => openAuth("admin")}>♙ Kitchen Admin Login</button></div>
    </div>
    <div className="footer-bottom"><span>© 2026 Yummy . All rights reserved.</span><span>♧ 100% Eco Packaging　 •　 Fast Express Dispatch</span></div>
  </footer>;
}