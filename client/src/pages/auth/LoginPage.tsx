import { useEffect,useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Link,useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card,CardContent,CardDescription,CardHeader,CardTitle,CardFooter } from "@/components/ui/card";
import Header from "@/components/Header";
import EyeLogo from "@/components/EyeLogo";
import {Eye,EyeOff,Mail,Lock} from "lucide-react";
export default function LoginPage(){
 const {login,isAuthenticated,isAdmin,user,session,loading:authLoading,passwordRecovery,finishPasswordRecovery}=useAuth();
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [show,setShow]=useState(false);
 const [mode,setMode]=useState<"login"|"forgot">(()=>new URLSearchParams(window.location.search).get("recuperar")==="1"?"forgot":"login");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");const [,setLocation]=useLocation();
 useEffect(()=>{if(!(isAuthenticated&&user&&!authLoading&&!passwordRecovery&&mode==="login"))return;const volver=new URLSearchParams(window.location.search).get("volver")||"";setLocation(/^\/destacados(\?[\w=&%.-]*)?$/.test(volver)?volver:isAdmin?"/admin":"/dashboard",{replace:true});},[isAuthenticated,user,authLoading,passwordRecovery,mode,isAdmin,setLocation]);
 async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");setMessage("");
 try{
 if(passwordRecovery){
   if(!session){setError("El enlace de recuperación no es válido. Solicita otro.");return;}
   if(password.length<12||password!==confirm){setError("Usa al menos 12 caracteres y repite la misma contraseña.");return;}
   const {error}=await supabase.auth.updateUser({password});if(error){setError(error.message);return;}
   await supabase.auth.signOut({scope:"global"});
   finishPasswordRecovery();setPassword("");setConfirm("");setMode("login");setMessage("Contraseña actualizada. Entra con tu nueva contraseña.");setLocation("/login",{replace:true});
 }else if(mode==="forgot"){
   const {error}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:window.location.origin+"/login?recuperar=1"});
   if(error){setError("No se pudo enviar el enlace. "+error.message);return;}
   setMessage("Si existe una cuenta con ese correo, recibirás un enlace para crear una nueva contraseña. Revisa también spam.");
 }else{
   const r=await login(email,password);if(r.error)setError(r.error);
 }
 }catch{setError("No se pudo conectar. Inténtalo otra vez.");}finally{setBusy(false)}
 }
 const title=passwordRecovery?"Crea una nueva contraseña":mode==="forgot"?"Recupera tu contraseña":"Iniciar sesión";
 return <div className="min-h-screen bg-gradient-to-b from-[#0a1628] via-[#0f2035] to-[#142d45] flex flex-col"><Header/><div className="flex-1 flex items-center justify-center p-4"><div className="w-full max-w-md"><div className="flex flex-col items-center mb-5"><EyeLogo size={60} glow/><p className="text-white font-semibold text-lg mt-3">Visto en Maps</p></div><Card className="bg-white text-slate-950"><CardHeader><CardTitle>{title}</CardTitle><CardDescription>{passwordRecovery?"Elige una contraseña segura y guárdala en tu gestor de contraseñas.":mode==="forgot"?"Te enviaremos un enlace de un solo uso a tu correo.":"Accede a tu cuenta de Visto en Maps."}</CardDescription></CardHeader><form onSubmit={submit}><CardContent className="space-y-4">
 {!passwordRecovery&&<div className="space-y-2"><Label htmlFor="email" className="flex items-center gap-2"><Mail size={16}/> Correo electrónico</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@email.com" required/></div>}
 {(passwordRecovery||mode==="login")&&<div className="space-y-2"><Label htmlFor="password" className="flex items-center gap-2"><Lock size={16}/> {passwordRecovery?"Nueva contraseña":"Contraseña"}</Label><div className="relative"><Input id="password" type={show?"text":"password"} autoComplete={passwordRecovery?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} className="pr-12" required minLength={passwordRecovery?12:undefined}/><button type="button" aria-label={show?"Ocultar contraseña":"Mostrar contraseña"} onClick={()=>setShow(v=>!v)} className="absolute right-0 inset-y-0 px-3 text-slate-600">{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>}
 {passwordRecovery&&<div className="space-y-2"><Label htmlFor="confirm">Repite la contraseña</Label><Input id="confirm" type={show?"text":"password"} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required minLength={12}/></div>}
 {error&&<p role="alert" className="rounded-lg bg-red-50 text-red-800 px-3 py-2 text-sm">{error}</p>}{message&&<p role="status" className="rounded-lg bg-emerald-50 text-emerald-800 px-3 py-2 text-sm">{message}</p>}
 </CardContent><CardFooter className="flex flex-col gap-3"><Button type="submit" className="w-full min-h-11" disabled={busy||(authLoading&&passwordRecovery)}>{busy?"Procesando…":passwordRecovery?"Guardar nueva contraseña":mode==="forgot"?"Enviar enlace de recuperación":"Entrar"}</Button>{!passwordRecovery&&<button type="button" className="text-sm font-bold text-[#1B4965] underline" onClick={()=>{setMode(v=>v==="login"?"forgot":"login");setError("");setMessage("");setPassword("");}}>{mode==="login"?"¿Has olvidado tu contraseña?":"Volver a iniciar sesión"}</button>}{mode==="login"&&!passwordRecovery&&<p className="text-sm text-slate-600">¿No tienes cuenta? <Link href="/register" className="underline font-semibold">Regístrate</Link></p>}</CardFooter></form></Card></div></div></div>
}
