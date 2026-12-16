import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import bcrypt from 'bcryptjs';
import {connectDB} from '@/lib/db';
import {Admin,Customer} from '@/lib/models';
import {createSession} from '@/lib/auth';
import {issueCustomerSession,revokeCustomerSession,clearCustomerCookie} from '@/lib/customer-auth/session';
import {consumeCustomerAuthLimit} from '@/lib/customer-auth/rate-limit';
import {isSameOriginRequest} from '@/lib/customer-auth/origin';
const schema=z.object({identifier:z.string().trim().min(3).max(254),password:z.string().min(1).max(128)});
export async function POST(req:NextRequest){
if(!isSameOriginRequest(req))return NextResponse.json({error:'Invalid request origin.'},{status:403});
const parsed=schema.safeParse(await req.json().catch(()=>null));
if(!parsed.success)return NextResponse.json({error:'Enter your email or phone and password.'},{status:400});
const raw=parsed.data.identifier,email=raw.toLowerCase(),identifier=raw.includes('@')?email:raw.replace(/\D/g,'');
try{
const limit=await consumeCustomerAuthLimit('unified-login',identifier,5,15*60*1000);
if(!limit.allowed)return NextResponse.json({error:'Too many sign-in attempts. Try again later.'},{status:429,headers:{'Retry-After':String(limit.retryAfterSeconds)}});
await connectDB();
if(raw.includes('@')){
const admin=await Admin.findOne({email});
if(admin&&await bcrypt.compare(parsed.data.password,admin.passwordHash)){
await revokeCustomerSession(req);
const res=NextResponse.json({ok:true,role:'admin',redirect:'/admin'});
clearCustomerCookie(res);
res.cookies.set('admin_session',await createSession(email),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:30*24*60*60});
return res;
}}
const customer=raw.includes('@')?await Customer.findOne({email}):await Customer.findOne({phone:identifier});
if(!customer?.passwordHash||!customer.emailVerifiedAt||!await bcrypt.compare(parsed.data.password,customer.passwordHash))return NextResponse.json({error:'Email/phone or password is incorrect, or the account is not verified.'},{status:401});
const res=NextResponse.json({ok:true,role:'customer',redirect:'/account'});
res.cookies.set('admin_session','',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0});
await issueCustomerSession(String(customer._id),req.headers.get('user-agent')||'',res);
return res;
}catch{return NextResponse.json({error:'Sign in is temporarily unavailable.'},{status:503})}
}
