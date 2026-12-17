import {createClient} from "@supabase/supabase-js";
export async function mailAdmin(authorization:unknown){
 const token=String(authorization||"").replace(/^Bearer\s+/i,"");if(!token||!process.env.VITE_SUPABASE_URL||!process.env.VITE_SUPABASE_ANON_KEY)return null;
 const client=createClient(process.env.VITE_SUPABASE_URL,process.env.VITE_SUPABASE_ANON_KEY,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.auth.getUser(token);if(error||!data.user)return null;const p=await client.from("profiles").select("rol").eq("id",data.user.id).single();return p.data?.rol==="admin"?{client,user:data.user}:null;
}
