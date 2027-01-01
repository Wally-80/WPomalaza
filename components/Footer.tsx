'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import { db } from '@/lib/firebase/client'
import { doc, onSnapshot } from 'firebase/firestore'
import { useLanguage } from '@/context/LanguageContext'
import { 
  Github, Twitter, Linkedin, Heart, Mail, 
  Instagram, Youtube, Facebook, Globe, MessageCircle, Share2
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

interface SocialLink {
  id: string
  name: string
  icon: string
  url: string
  active: boolean
}

const ICON_MAP: Record<string, any> = {
  Github,
  Linkedin,
  Twitter,
  Instagram,
  Youtube,
  Facebook,
  Mail,
  Globe,
  WhatsApp: MessageCircle,
  Link: Share2
}

// The static HTML and the first browser render must match across New Year.
const subscribeToYear = () => () => {}
const getCurrentYear = () => new Date().getFullYear()
const getServerYear = () => null

export default function Footer() {
  const { t } = useLanguage()
  const year = useSyncExternalStore<number | null>(subscribeToYear, getCurrentYear, getServerYear)
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([])

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'main'), (doc) => {
      if (doc.exists()) {
        const data = doc.data()
        
        // Handle both new array format and old object format
        if (Array.isArray(data.socialLinks)) {
          setSocialLinks(data.socialLinks)
        } else if (data.socials && typeof data.socials === 'object') {
          const legacyLinks: SocialLink[] = []
          Object.entries(data.socials).forEach(([key, value]) => {
            if (value && typeof value === 'string') {
               const iconName = key.charAt(0).toUpperCase() + key.slice(1)
               legacyLinks.push({
                 id: key,
                 name: iconName,
                 icon: iconName,
                 url: value,
                 active: true
               })
            }
          })
          setSocialLinks(legacyLinks)
        }
      }
    })
    return () => unsubscribe()
  }, [])

  const activeSocials = socialLinks.filter(s => s.active && s.url)

  return (
    <footer className="bg-white border-t border-gray-100 pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex flex-col md:flex-row justify-between gap-12 mb-16">
          <div className="max-w-sm">
            <Link href="/" className="flex items-center gap-3 group mb-6">
              <div className="relative w-8 h-8 bg-brand-50 rounded-lg overflow-hidden border border-brand-100/50 group-hover:shadow-brand-500/10 transition-all">
                <Image 
                  src="/icon.png?v=6" 
                  alt="WP Logo" 
                  fill 
                  className="object-cover p-1"
                />
              </div>
              <span className="text-xl font-bold text-gray-900 group-hover:text-brand-600 transition-colors">
                WPomalaza
              </span>
            </Link>
            <p className="text-gray-500 font-medium leading-relaxed mb-8">
              A modern portfolio showcasing professional web development work, built with high-performance technologies.
            </p>
            <div className="flex flex-wrap gap-4">
               {activeSocials.map((social) => {
                 const IconComp = ICON_MAP[social.icon] || Globe
                 return (
                   <a 
                    key={social.id}
                    href={social.url.startsWith('http') ? social.url : `mailto:${social.url}`} 
                    target={social.url.startsWith('http') ? "_blank" : undefined}
                    className="w-10 h-10 bg-gray-50 text-gray-400 rounded-xl flex items-center justify-center hover:bg-brand-500 hover:text-white transition-all shadow-sm"
                    title={social.name}
                   >
                    <IconComp className="w-5 h-5" />
                   </a>
                 )
               })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-16">
            <nav className="flex flex-col gap-4">
              <span className="text-xs font-black text-brand-500 uppercase tracking-[0.2em] mb-2">{t.nav.home}</span>
              <Link href="#about" className="text-gray-900 font-bold hover:text-brand-500 transition-colors">{t.nav.about}</Link>
              <Link href="#projects" className="text-gray-900 font-bold hover:text-brand-500 transition-colors">{t.nav.projects}</Link>
              <Link href="#services" className="text-gray-900 font-bold hover:text-brand-500 transition-colors">{t.nav.services}</Link>
            </nav>
            <nav className="flex flex-col gap-4">
               <span className="text-xs font-black text-brand-500 uppercase tracking-[0.2em] mb-2">Social</span>
               {activeSocials.map((social) => (
                 <a 
                  key={social.id}
                  href={social.url.startsWith('http') ? social.url : `mailto:${social.url}`} 
                  target={social.url.startsWith('http') ? "_blank" : undefined}
                  className="text-gray-900 font-bold hover:text-brand-500 transition-colors"
                 >
                   {social.name}
                 </a>
               ))}
               <Link href="/admin/login" className="text-gray-400 font-bold hover:text-brand-500 transition-colors pt-4 border-t border-gray-50 mt-4 text-xs italic">
                 Admin Portal
               </Link>
            </nav>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between pt-10 border-t border-gray-50 text-sm text-gray-400 font-bold">
          <p>© {year === null ? '' : `${year} `}Walter Pomalaza — {t.footer.rights}</p>
          <p className="flex items-center gap-2 mt-4 md:mt-0">
             {t.footer.builtWith} <Heart className="w-4 h-4 text-brand-500" />
          </p>
        </div>
      </div>
    </footer>
  )
}
