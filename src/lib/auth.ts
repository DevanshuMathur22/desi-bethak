import {SignJWT,jwtVerify} from 'jose';
import {cookies} from 'next/headers';
import {connectDB} from '@/lib/db';
import {Admin} from '@/lib/models';
function getSecret(){const v=process.env.AUTH_SECRET;if(!v||v.length<32)throw new Error('AUTH_SECRET must contain at least 32 characters');return new TextEncoder().encode(v)}
export async function createSession(sub:string){return new SignJWT({role:'admin'}).setProtectedHeader({alg:'HS256'}).setSubject(sub).setIssuedAt().setExpirationTime('30d').sign(getSecret())}
export async function getAdmin(){const token=(await cookies()).get('admin_session')?.value;if(!token)return null;try{const {payload}=await jwtVerify(token,getSecret());if(payload.role!=='admin'||typeof payload.sub!=='string')return null;await connectDB();return await Admin.findOne({email:payload.sub.toLowerCase(),$or:[{active:true},{active:{$exists:false}}]}).lean()}catch{return null}}
export async function isAdmin(permission?:string){const a=await getAdmin();if(!a)return false;if(!permission||a.role==='owner'||a.role==='admin')return true;return Array.isArray(a.permissions)&&a.permissions.includes(permission)}
export async function isPrimaryAdmin(){return (await getAdmin())?.role==='owner'}
