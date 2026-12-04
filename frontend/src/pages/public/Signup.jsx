import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
export default function Signup({openAuth}) {
  const navigate = useNavigate();
  useEffect(()=>{openAuth("customer","signup");},[]);
  return <main className="route-placeholder"><h1>Join Yummy Cafe</h1><p>Create an account to get started.</p><button className="primary-btn" onClick={()=>openAuth("customer","signup")}>Open sign up</button><button className="text-button" onClick={()=>navigate("/login")}>Already registered? Sign in</button></main>;
}