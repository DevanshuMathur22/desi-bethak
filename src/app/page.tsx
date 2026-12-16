'use client';
import Link from 'next/link'; import Image from 'next/image'; import { ArrowDown, ArrowUpRight, ArrowRight, Sparkles } from 'lucide-react'; import { useEffect, useState } from 'react'; import { motion } from 'motion/react'; import { Item, useCart } from '@/components/CartProvider';
export default function Home(){const [products,setProducts]=useState<Item[]>([]);useEffect(()=>{fetch('/api/menu').then(r=>r.ok?r.json():null).then(d=>d&&setProducts(d.products.map((p:Item&{id?:string})=>({...p,_id:p._id||p.id||p.name})).filter((p:Item)=>p.featured).slice(0,3))).catch(()=>{})},[]);return <><section className="hero"><div className="heroImage">{products[0]?.image&&<Image src={products[0].image} alt="" fill priority sizes="100vw"/>}</div><div className="heroShade"/><div className="heroContent"><motion.div initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} transition={{duration:.75}}><div className="eyebrow"><span/> APNA DESI BETHAK</div><h1>Come hungry.<br/><em>Dil se khao.</em></h1><p>Ghar ke swaad se inspired Indian favourites — freshly made, dil se served, aur sabke saath enjoy karne ke liye.</p><div className="heroActions"><Link className="button buttonGold" href="/menu">Menu dekhein <ArrowUpRight size={17}/></Link><a className="textLink light" href="#story">Hamari kahani <ArrowDown size={15}/></a></div></motion.div></div><div className="heroNote"><span>01 — 03</span><div/><span>TAZA BANE. SABKE SAATH.</span></div><div className="heroSeal"><span>GREAT FOOD<br/>GOOD COMPANY<br/>ALWAYS</span><i>✳</i></div></section><div className="ticker"><span>MADE FRESH</span><i>✳</i><span>SERVED WITH LOVE</span><i>✳</i><span>ALWAYS ROOM AT OUR TABLE</span><i>✳</i><span>MADE FRESH</span></div><section className="introSection" id="story"><div className="sectionKicker"><span>01</span> APNI BETHAK, APNA SWAAD</div><div className="introGrid"><h2>Ghar jaisa swaad,<br/><em>thoda sa magic.</em></h2><div><p>Desi Bethak mein har meal ek chhoti si bethak hai. Apne masale, apne flavours aur woh swaad jo ghar ki yaad dila de.</p><Link className="textLink" href="/menu">Aaiye, jagah khaali hai <ArrowRight size={16}/></Link></div></div></section><section className="featuredSection"><div className="sectionHeader"><div><div className="sectionKicker"><span>02</span> KITCHEN SE DIL TAK</div><h2>Apni kitchen se<br/><em>aapki table tak.</em></h2></div><Link className="textLink" href="/menu">Poora menu dekhein <ArrowUpRight size={17}/></Link></div>{products.length?<div className="productGrid">{products.map((p,i)=><ProductCard key={p._id} p={p} index={i}/>)}</div>:<div className="menuPending"><Sparkles size={19}/><span>Our kitchen is putting the finishing touches on the menu.</span><Link href="/menu">Come have a look <ArrowRight size={15}/></Link></div>}</section><Link className="floatingOrder" href="/menu">Order Now <ArrowUpRight size={16}/></Link><footer className="siteFooter">
<div className="footerMain">
<div className="footerBrand">
<div className="footerLogo"><span>दे</span><b>DESI BETHAK</b></div>
<p>Apna khana. Apne log. Apni Bethak.<br/>Har bite mein thoda ghar jaisa swaad.</p>
<span className="footerPromise">INDIAN KITCHEN · EST. WITH LOVE</span>
</div>
<div className="footerLinks">
<small>EXPLORE</small>
<Link href="/">Home</Link>
<Link href="/menu">Menu</Link>
<Link href="/#story">Our Story</Link>
<Link href="/privacy">Privacy Policy</Link>
<Link href="/terms">Terms of Service</Link>
</div>
<div className="footerOrder">
<small>BHUKH LAGI HAI?</small>
<h3>Toh phir<br/><em>kuch achha ho jaaye.</em></h3>
<Link className="button buttonGold" href="/menu">Order Now <ArrowUpRight size={16}/></Link>
</div>
</div>
<div className="footerBottom"><span>© 2026 Desi Bethak. All rights reserved.</span><span>GOOD FOOD. GOOD COMPANY.</span></div>
</footer></>}
function ProductCard({p,index}:{p:Item,index:number}){const {add}=useCart();return <motion.article className="dishFeature" initial={{opacity:0,y:18}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:index*.1}}><Link href="/menu" className="dishFeatureImage">{p.image?<Image src={p.image} alt={p.name} fill sizes="120px"/>:<div className="imagePlaceholder"><span>DB</span></div>}</Link><div className="dishFeatureInfo"><small>{p.category?.name||'DESI BETHAK SPECIAL'}</small><h3>{p.name}</h3><span>{p.price===null?'Price to confirm':`₹${p.price.toLocaleString('en-IN')}`}</span></div>{p.price!==null&&<button className="dishFeatureAdd" onClick={()=>add(p)} aria-label={`Add ${p.name} to bag`}>+</button>}</motion.article>}
