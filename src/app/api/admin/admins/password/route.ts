import {NextRequest,NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {z} from 'zod';
import {connectDB} from '@/lib/db';
import {Admin,AdminAudit} from '@/lib/models';
import {getAdmin} from '@/lib/auth';
import {isSameOriginRequest} from '@/lib/customer-auth/origin';
export async function POST(req:NextRequest){if(!isSameOriginRequest(req))return NextResponse.json({error:'Invalid origin'},{status:403});const a=await getAdmin();if(!a)return NextResponse.json({error:'Unauthorized'},{status:401});const b=await req.json().catch(()=>null);const v=z.object({password:z.string().min(12).max(128)}).safeParse(b);if(!v.success)return NextResponse.json({error:'Password must be at least 12 characters'},{status:400});await connectDB();await Admin.updateOne({_id:a._id},{$set:{passwordHash:await bcrypt.hash(v.data.password,12),mustChangePassword:false}});await AdminAudit.create({actor:a._id,target:a._id,action:'password_changed'});return NextResponse.json({ok:true})}
