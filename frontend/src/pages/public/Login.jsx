import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
export default function Login({openAuth}) {
  const navigate = useNavigate();
  useEffect(()=>{openAuth("customer");},[]);
  return <main className="route-placeholder"><h1>Welcome back to Yummy!</h1><p>Sign in to continue ordering your favourites.</p><button className="primary-btn" onClick={()=>openAuth("customer")}>Open sign in</button><button className="text-button" onClick={()=>navigate("/signup")}>Create an account</button></main>;
}