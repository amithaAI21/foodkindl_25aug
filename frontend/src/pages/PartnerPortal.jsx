import { useState, useRef } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Store, LogIn, Eye, EyeOff } from 'lucide-react';
import { useAuth, getAccountType } from '../context/AuthContext';
import api from '../api';

function errorText(err, fallback) {
  const data = err?.response?.data;
  for (const key of ['detail','error','message','non_field_errors','first_name','last_name','full_name','email','phone_number','password','account_type']) {
    const value = data?.[key];
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && value.length) return String(value[0]);
  }
  return !err?.response && err?.message ? err.message : fallback;
}
function Password({ label, value, onChange, fresh = false }) {
  const [show, setShow] = useState(false);
  return <label>{label}<div className="pp-password"><input type={show ? 'text' : 'password'} value={value} onChange={onChange} required minLength={fresh ? 8 : undefined} autoComplete={fresh ? 'new-password' : 'current-password'} placeholder={fresh ? 'At least 8 characters' : 'Enter password'} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>;
}
export default function PartnerPortal() {
  const { user, loading, login, register, logout, reloadUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [credentials, setCredentials] = useState({email:'', password:''});
  const [form, setForm] = useState({first_name:'',last_name:'',email:'',phone_number:'',password:'',confirm_password:''});
  const [agree,setAgree] = useState(false);
  const [busy,setBusy] = useState('');
  const lock = useRef(false);
  const [loginError,setLoginError] = useState('');
  const [registerError,setRegisterError] = useState('');
  const [created,setCreated] = useState(false);
  const [notice,setNotice] = useState('');
  const [resendNotice,setResendNotice] = useState('');
  const [needsVerification,setNeedsVerification] = useState(false);
  const update = (key,value) => setForm(prev => ({...prev,[key]:value}));
  const updateLogin = (key,value) => setCredentials(prev => ({...prev,[key]:value}));
  async function submitLogin(e) {
    e.preventDefault(); if(lock.current) return; lock.current=true; setBusy('login'); setLoginError(''); setNeedsVerification(false);
    try {
      let current = await login(credentials.email.trim().toLowerCase(), credentials.password);
      if (!getAccountType(current)) current = await reloadUser();
      if (getAccountType(current) !== 'partner') { logout(); throw new Error('Please use a restaurant partner account. Members can use the regular login page.'); }
      navigate('/partner/dashboard',{replace:true});
    } catch(err) {
      setNeedsVerification([err?.response?.data?.code].flat().includes('email_not_verified'));
      setLoginError(errorText(err,'Unable to log in. Please try again.'));
    } finally { lock.current=false; setBusy(''); }
  }
  async function submitRegister(e) {
    e.preventDefault(); if(lock.current || created) return; setRegisterError('');
    if (!agree) { setRegisterError('Please accept the terms and privacy policy.'); return; }
    if (!form.first_name.trim() || !form.last_name.trim()) { setRegisterError('Enter your first and last name.'); return; }
    if (form.password !== form.confirm_password) { setRegisterError('Passwords do not match.'); return; }
    lock.current=true; setBusy('register');
    try {
      const email = form.email.trim().toLowerCase();
      const result = await register({...form,first_name:form.first_name.trim(),last_name:form.last_name.trim(),email,account_type:'partner'});
      setCreated(true); setNotice(result?.email_sent === false ? 'Account created, but the verification email could not be sent. Request a new link below.' : 'Account created. Check your inbox and spam folder to verify your email before logging in.');
      setCredentials({email,password:''}); setForm(prev=>({...prev,email,password:'',confirm_password:''}));
    } catch(err) { setRegisterError(errorText(err,'Unable to register. Please try again.')); }
    finally { lock.current=false; setBusy(''); }
  }
  async function resend(email) {
    if(lock.current) return; if(!email.trim()) {setResendNotice('Enter your email first.');return;}
    lock.current=true;setBusy('resend');setResendNotice('');
    try {await api.post('/auth/email/verification/resend/',{email:email.trim().toLowerCase()});setResendNotice('If your account awaits verification, a new link will be sent.');}
    catch(err){setResendNotice(errorText(err,'Unable to resend. Please try again later.'));}
    finally{lock.current=false;setBusy('');}
  }
  if (!loading && getAccountType(user)==='partner' && !busy) return <Navigate to="/partner/dashboard" replace/>;
  return <main className="pp-page">
    <header className="pp-top"><Link to="/"><ArrowLeft size={17}/> Back to Homepage</Link><span><Store size={19}/> FoodKindl for Partners</span></header>
    <section className="pp-hero"><h1>More diners. <em>More connections.</em></h1><p>Reach new diners and manage your restaurant with FoodKindl.</p></section>
    {user && getAccountType(user)!=='partner' && <p className="pp-notice">You are signed in as a member. <button type="button" disabled={!!busy} onClick={logout}>Sign out to switch accounts</button></p>}
    <div className="pp-grid">
      <section className="pp-card"><LogIn className="pp-icon"/><h2>Partner Login</h2><p>Welcome back to your restaurant studio.</p>
        {params.get('verified')==='1' && <p role="status">Email verified. Please log in.</p>}
        {params.get('verified')==='0' && <p role="alert">Verification link invalid or expired.</p>}
        <form onSubmit={submitLogin}><fieldset disabled={loading || !!busy || !!user}>
          <label>Email address<input type="email" required autoComplete="email" value={credentials.email} onChange={e=>updateLogin('email',e.target.value)} placeholder="you@example.com"/></label>
          <Password label="Password" value={credentials.password} onChange={e=>updateLogin('password',e.target.value)}/>
          <Link className="pp-forgot" to="/forgot-password">Forgot password?</Link>
          {loginError && <p role="alert" className="pp-error">{loginError}</p>}
          <button className="pp-primary" type="submit">{busy==='login'?'Logging in…':'Login to Dashboard'} <ArrowRight size={17}/></button>
        </fieldset></form>
        {(needsVerification || params.get('verified')==='0') && <button className="pp-secondary" disabled={!!busy} onClick={()=>resend(credentials.email)}>Resend verification email</button>}
        <p className="pp-note">Manage restaurant details, menus, photos and bookings in one place.</p><Link to="/login">Member login</Link>
      </section>
      <section className="pp-card"><Store className="pp-icon"/><h2>Register Your Business</h2><p>Start your partnership journey.</p>
        {created ? <div className="pp-notice" role="status"><strong>Account created</strong><p>{notice}</p><button className="pp-secondary" disabled={!!busy} onClick={()=>resend(form.email)}>Resend verification email</button><p>After verification, use the login form on this page.</p></div> : <form onSubmit={submitRegister}><fieldset disabled={loading || !!busy || !!user}>
          <div className="pp-names">{[['first_name','First name'],['last_name','Last name']].map(([key,label])=><label key={key}>{label}<input required autoComplete={key==='first_name'?'given-name':'family-name'} value={form[key]} onChange={e=>update(key,e.target.value)}/></label>)}</div>
          <label>Business email<input type="email" required autoComplete="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@restaurant.com"/></label>
          <label>Mobile number (+91)<input type="tel" required pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" value={form.phone_number} onChange={e=>update('phone_number',e.target.value.replace(/\D/g,'').slice(0,10))}/></label>
          <Password fresh label="Password" value={form.password} onChange={e=>update('password',e.target.value)}/>
          <Password fresh label="Confirm password" value={form.confirm_password} onChange={e=>update('confirm_password',e.target.value)}/>
          <label className="pp-agree"><input type="checkbox" required checked={agree} onChange={e=>setAgree(e.target.checked)}/><span>I agree to the <Link to="/terms" target="_blank" rel="noopener">Terms of Use</Link> and <Link to="/privacy" target="_blank" rel="noopener">Privacy Policy</Link>.</span></label>
          {registerError && <p className="pp-error" role="alert">{registerError}</p>}
          <button className="pp-primary" type="submit">{busy==='register'?'Creating account…':'Create Partner Account'} <ArrowRight size={17}/></button>
        </fieldset></form>}
      </section>
    </div>
    {resendNotice && <p className="pp-notice" role="status">{resendNotice}</p>}
    <footer>Add your restaurant details and menu after logging in.<br/>© 2026 KnightnKindle Pvt Ltd</footer>
    <style>{`
      .pp-page{min-height:100vh;background:#100b08;color:#fff5eb;padding:18px 24px;font-family:inherit;color-scheme:dark}.pp-page *{box-sizing:border-box}.pp-page a{color:#ff9a59;text-decoration:none}.pp-page a:hover{text-decoration:underline}.pp-top,.pp-grid,.pp-hero,.pp-page footer,.pp-page>.pp-notice{max-width:1000px;margin-inline:auto}.pp-top{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px}.pp-top a,.pp-top span{display:flex;align-items:center;gap:8px}.pp-hero{text-align:center;padding:20px 0}.pp-hero h1{font-size:clamp(26px,4vw,38px);margin:0 0 8px;line-height:1.2}.pp-hero em{color:#ff873e;font-style:normal}.pp-hero p,.pp-card>p{color:#cdbdb0;margin:0 0 14px;font-size:14px}.pp-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}.pp-card{background:#21170f;border:1px solid #553825;border-radius:16px;padding:22px;min-width:0}.pp-icon{color:#ff873e}.pp-card h2{font-size:23px;margin:8px 0 5px}.pp-card fieldset{border:0;padding:0;margin:0;min-width:0;display:grid;gap:12px}.pp-card label{display:grid;gap:5px;font-size:13px;color:#e8d9cd}.pp-card input:not([type=checkbox]){width:100%;min-width:0;background:#130e0a;color:#fff5eb;border:1px solid #604331;border-radius:8px;padding:10px 12px;font:inherit;min-height:42px}.pp-password{position:relative}.pp-password input{padding-right:45px!important}.pp-password button{position:absolute;right:5px;top:3px;background:none;border:0;color:#cdbdb0;padding:8px;cursor:pointer}.pp-names{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pp-card .pp-agree{display:flex;align-items:flex-start;gap:8px}.pp-agree input{accent-color:#ff873e}.pp-primary,.pp-secondary,.pp-notice button{border:0;border-radius:8px;padding:11px 14px;font:inherit;font-weight:700;cursor:pointer}.pp-primary{background:#ff873e;color:#160c06;display:flex;align-items:center;justify-content:center;gap:8px;width:100%}.pp-secondary,.pp-notice button{background:#392317;color:#ffb17d;margin-top:10px}.pp-page button:disabled{opacity:.6;cursor:not-allowed}.pp-page :focus-visible{outline:2px solid #ff873e;outline-offset:3px}.pp-forgot{justify-self:end;font-size:13px}.pp-card .pp-note{border-top:1px solid #493427;padding-top:16px;margin-top:20px}.pp-error{color:#ffb4a5;font-size:13px;margin:0}.pp-notice{background:#302017;border:1px solid #80502e;border-radius:8px;padding:12px;font-size:14px}.pp-page footer{text-align:center;color:#b9a99b;font-size:12px;line-height:1.8;padding:20px 0 0}@media(max-width:720px){.pp-page{padding:14px}.pp-grid{grid-template-columns:1fr}.pp-card{padding:18px}.pp-top{flex-wrap:wrap}.pp-names{grid-template-columns:1fr 1fr}}
    `}</style>
  </main>;
}
