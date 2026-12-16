'use client';
import {usePathname} from 'next/navigation';
import {Navbar} from '@/components/Navbar';
export function ConditionalNavbar(){const pathname=usePathname();return pathname.startsWith('/admin')?null:<Navbar/>}
