'use client'

import { useState, useEffect } from 'react'
import { db, auth } from '@/lib/firebase/client'
import { collection, query, orderBy, onSnapshot, deleteDoc, doc, updateDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import ProjectForm from '../components/ProjectForm'
import ProfileSettings from '../components/ProfileSettings'
import InquiryInbox from '../components/InquiryInbox'
import ProposalManager from '../components/ProposalManager'
import ClientHistory from '../components/ClientHistory'
import NotificationTray from '../components/NotificationTray'
import { subscribeToProposals, Proposal } from '@/lib/firebase/proposals'
import { 
  Plus, Edit2, Trash2, LogOut, LayoutDashboard, 
  Settings, User, ExternalLink, Github, Loader2,
  AlertCircle, CheckCircle2, Briefcase, Mail,
  LayoutGrid, ChevronRight, Menu, X, ChevronUp, ChevronDown,
  FileText, ClipboardList
} from 'lucide-react'
import Image from 'next/image'

type Tab = 'projects' | 'profile' | 'inbox' | 'proposals' | 'clients'

interface ContactMessage {
  id: string
  name: string
  email: string
  message: string
  timestamp: any
  read: boolean
}

interface Project {
  id: string
  title: string
  description: string
  image_url: string
  live_url: string
  github_url: string
  technologies: string[]
  display_order?: number
}

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('projects')
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [contacts, setContacts] = useState<ContactMessage[]>([])
  const [status, setStatus] = useState({ type: '', message: '' })
  const [portalSettings, setPortalSettings] = useState({
    title: 'Admin Portal',
    subtitle: 'Premium Identity v2.0'
  })
  const router = useRouter()

  useEffect(() => {
    if (authLoading || !user) return

    // Projects Listener
    const projectQuery = query(collection(db, 'projects'))
    const unsubProjects = onSnapshot(projectQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Project[]
      const sortedData = [...data].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999))
      setProjects(sortedData)
      setLoading(false)
    })

    // Proposals Listener
    const unsubProposals = subscribeToProposals((data) => {
      // Logic for new acceptance notification toast
      const oldAcceptedCount = proposals.filter(p => p.status === 'accepted').length
      const newAcceptedCount = data.filter(p => p.status === 'accepted').length
      
      if (newAcceptedCount > oldAcceptedCount && oldAcceptedCount > 0) {
         setStatus({ type: 'success', message: '🎉 NEW PROPOSAL ACCEPTED! A client just signed a contract.' })
         setTimeout(() => setStatus({ type: '', message: '' }), 10000)
      }
      setProposals(data)
    })

    // Contacts Listener
    const contactQuery = query(collection(db, 'contacts'), orderBy('timestamp', 'desc'))
    const unsubContacts = onSnapshot(contactQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ContactMessage[]
      setContacts(data)
    })

    // Branding Listener
    const unsubBranding = onSnapshot(doc(db, 'settings', 'main'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data()
        setPortalSettings({
          title: data.portal_title || 'Admin Portal',
          subtitle: data.portal_subtitle || 'Premium Identity v2.0'
        })
      }
    })

    return () => {
      unsubProjects()
      unsubProposals()
      unsubContacts()
      unsubBranding()
    }
  }, [user, authLoading])

  const moveProject = async (id: string, direction: 'up' | 'down') => {
    const index = projects.findIndex(p => p.id === id)
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === projects.length - 1) return

    const targetIndex = direction === 'up' ? index - 1 : index + 1
    const currentProject = projects[index]
    const targetProject = projects[targetIndex]

    try {
      // Simple swap logic
      const tmpOrder = currentProject.display_order || index + 1
      const targetOrder = targetProject.display_order || targetIndex + 1
      
      await updateDoc(doc(db, 'projects', currentProject.id), { display_order: targetOrder })
      await updateDoc(doc(db, 'projects', targetProject.id), { display_order: tmpOrder })
      
      setStatus({ type: 'success', message: 'Order updated!' })
      setTimeout(() => setStatus({ type: '', message: '' }), 2000)
    } catch (err) {
      console.error('Error reordering:', err)
      setStatus({ type: 'error', message: 'Failed to reorder projects.' })
    }
  }

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/admin/login')
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await deleteDoc(doc(db, 'projects', id))
        setStatus({ type: 'success', message: 'Project deleted successfully!' })
        setTimeout(() => setStatus({ type: '', message: '' }), 3000)
      } catch (err) {
        setStatus({ type: 'error', message: 'Failed to delete project.' })
      }
    }
  }

  const openEdit = (project: Project) => {
    setEditingProject(project)
    setIsFormOpen(true)
  }

  // Do not render the dashboard while authorization is pending or denied.
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-brand-500 animate-spin" />
      </div>
    )
  }

  const navItems = [
    { id: 'projects', label: 'Project Catalog', icon: Briefcase },
    { id: 'proposals', label: 'Service Proposals', icon: ClipboardList },
    { id: 'clients', label: 'Clients & CRM', icon: User },
    { id: 'inbox', label: 'Inquiry Inbox', icon: Mail },
    { id: 'profile', label: 'Profile Settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-[#FDFDFD] font-sans">
      {/* Mobile Nav Toggle */}
      <div className="lg:hidden fixed top-4 right-4 z-[60]">
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-3 bg-white shadow-xl rounded-2xl text-gray-900 border border-gray-100"
        >
          {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Modern Sidebar */}
      <aside className={`fixed left-0 top-0 bottom-0 w-80 bg-white border-r border-gray-100 p-10 z-50 transition-all duration-500 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-16">
          <div className="text-3xl font-black text-gray-900 tracking-tighter flex items-center gap-4">
             <div className="relative w-12 h-12 bg-brand-50 rounded-2xl overflow-hidden shadow-sm border border-brand-100/50">
               <Image 
                src="/icon.png?v=6" 
                alt="WP Logo" 
                fill 
                className="object-cover p-1.5"
               />
             </div>
             {portalSettings.title}
          </div>
          <p className="text-[10px] text-brand-600 font-black tracking-[0.2em] uppercase opacity-40 italic mt-3 pl-1">{portalSettings.subtitle}</p>
        </div>

        <nav className="space-y-3 flex-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as Tab)
                setIsSidebarOpen(false)
              }}
              className={`w-full group px-6 py-4 rounded-[1.5rem] flex items-center gap-4 font-extrabold text-sm transition-all relative ${
                activeTab === item.id 
                  ? 'bg-brand-500 text-white shadow-xl shadow-brand-500/20' 
                  : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'
              }`}
            >
              <item.icon className={`w-5 h-5 transition-transform ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`} />
              {item.label}
              {activeTab === item.id && (
                <div className="absolute right-4 p-1 bg-white/20 rounded-lg">
                  <ChevronRight className="w-3 h-3" />
                </div>
              )}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-10 left-10 right-10">
           <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-4 py-5 bg-red-50 text-red-500 rounded-[1.5rem] font-bold hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-95 group"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            Logout Session
          </button>
        </div>
      </aside>

      {/* Responsive Main Content */}
      <main className={`transition-all duration-500 lg:ml-80 p-8 md:p-12 lg:p-20 min-h-screen ${isSidebarOpen ? 'blur-sm lg:blur-0' : ''}`}>
        
        {/* Content Tabs */}
        <div className="relative">
          {activeTab === 'projects' && (
             <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
               {/* Dashboard Header Bar */}
               <div className="flex justify-between items-center mb-12">
                  <div className="hidden lg:block">
                     <p className="text-[10px] font-black text-brand-600 uppercase tracking-[0.3em]">Operational Oversight</p>
                     <h2 className="text-2xl font-black text-gray-900 tracking-tight">System Overview</h2>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <NotificationTray 
                      proposals={proposals} 
                      inquiries={contacts} 
                      activeTab={activeTab} 
                      onTabChange={setActiveTab}
                    />
                    <div className="h-10 w-px bg-gray-100 mx-2" />
                    <div className="flex items-center gap-4 bg-white p-2 pr-6 rounded-2xl border border-gray-100 shadow-sm">
                       <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center text-white font-black">
                          {user?.email?.[0].toUpperCase()}
                       </div>
                       <div className="hidden sm:block">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Authenticated as</p>
                          <p className="text-xs font-black text-gray-900 leading-none">{user?.email}</p>
                       </div>
                    </div>
                  </div>
               </div>

               <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-16 gap-8">
                <div>
                  <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight leading-none mb-3">Project Catalog</h1>
                  <p className="text-lg text-gray-400 font-medium tracking-tight">Showcase your latest professional milestones</p>
                </div>
                <button 
                  onClick={() => {
                    setEditingProject(null)
                    setIsFormOpen(true)
                  }}
                  className="flex items-center gap-4 px-10 py-5 bg-gray-900 text-white rounded-[2rem] font-black text-lg hover:bg-brand-600 transition-all shadow-[0_20px_50px_rgba(0,0,0,0.1)] hover:shadow-brand-500/20 active:scale-95"
                >
                  <Plus className="w-6 h-6" />
                  Add New Work
                </button>
              </div>

              {/* Status Alerts */}
              {status.message && (
                <div className={`mb-12 p-8 rounded-[2.5rem] flex items-center gap-4 border-2 animate-in slide-in-from-top-4 duration-500 ${
                  status.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'
                }`}>
                  {status.type === 'success' ? <CheckCircle2 className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
                  <p className="text-lg font-black">{status.message}</p>
                </div>
              )}

              {/* Project Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-10">
                {projects.map((project) => (
                  <div key={project.id} className="group h-full bg-white rounded-[3rem] border border-gray-100 hover:border-brand-100 overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-brand-500/5 transition-all duration-700 flex flex-col">
                    <div className="relative aspect-video bg-gray-50/80 overflow-hidden flex items-center justify-center">
                      {project.image_url ? (
                        <Image 
                          src={project.image_url} 
                          alt={project.title} 
                          fill 
                          className="object-contain p-4 group-hover:scale-105 transition-all duration-1000 ease-in-out" 
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-100 italic font-black text-6xl opacity-20">WP</div>
                      )}
                      
                      {/* Floating Actions */}
                      <div className="absolute top-5 right-5 lg:top-8 lg:right-8 flex flex-col gap-3 lg:translate-x-12 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 transition-all duration-500">
                        <button 
                          onClick={(e) => { e.stopPropagation(); moveProject(project.id, 'up') }}
                          title="Move Up"
                          className="p-3 lg:p-4 bg-white/95 backdrop-blur text-brand-600 rounded-2xl shadow-xl hover:bg-brand-500 hover:text-white transition-all active:scale-90"
                        >
                          <ChevronUp className="w-4 h-4 lg:w-5 lg:h-5" />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); moveProject(project.id, 'down') }}
                          title="Move Down"
                          className="p-3 lg:p-4 bg-white/95 backdrop-blur text-brand-600 rounded-2xl shadow-xl hover:bg-brand-500 hover:text-white transition-all active:scale-90"
                        >
                          <ChevronDown className="w-4 h-4 lg:w-5 lg:h-5" />
                        </button>
                        <button 
                          onClick={() => openEdit(project)}
                          className="p-3 lg:p-4 bg-white/95 backdrop-blur text-gray-900 rounded-2xl shadow-xl hover:bg-brand-500 hover:text-white transition-all active:scale-90"
                        >
                          <Edit2 className="w-4 h-4 lg:w-5 lg:h-5" />
                        </button>
                        <button 
                          onClick={() => handleDelete(project.id)}
                          className="p-3 lg:p-4 bg-white/95 backdrop-blur text-red-500 rounded-2xl shadow-xl hover:bg-red-500 hover:text-white transition-all active:scale-90"
                        >
                          <Trash2 className="w-4 h-4 lg:w-5 lg:h-5" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="p-10 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-2xl font-black text-gray-900 mb-4 group-hover:text-brand-600 transition-colors">{project.title}</h3>
                        <p className="text-gray-500 font-medium text-sm line-clamp-3 mb-8 leading-relaxed italic pr-4">"{project.description}"</p>
                        
                        <div className="flex flex-wrap gap-2 mb-4">
                          {project.technologies.slice(0, 3).map(tech => (
                            <span key={tech} className="px-4 py-1.5 bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl border border-gray-100 group-hover:bg-brand-50 group-hover:text-brand-500 transition-colors">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex gap-4 pt-8 border-t border-gray-50 mt-6">
                         <a href={project.live_url} target="_blank" className="flex-1 h-14 flex items-center justify-center bg-gray-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] transition-all hover:bg-brand-600 shadow-lg active:scale-95">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Live Demo
                        </a>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Empty State / Add New Card */}
                <div 
                  onClick={() => setIsFormOpen(true)}
                  className="group cursor-pointer bg-brand-50/20 rounded-[3rem] border-4 border-dashed border-brand-100 hover:border-brand-500 hover:bg-brand-500/5 transition-all p-12 flex flex-col items-center justify-center text-center gap-6 min-h-[450px]"
                >
                  <div className="w-24 h-24 bg-brand-500 text-white rounded-[2.5rem] flex items-center justify-center group-hover:scale-110 transition-transform shadow-xl shadow-brand-500/20">
                    <Plus className="w-12 h-12" />
                  </div>
                  <div>
                    <h4 className="text-2xl font-black text-gray-900 mb-2">Build Something New</h4>
                    <p className="text-gray-400 font-medium">Capture a new milestone for your catalog</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && <ProfileSettings />}
          {activeTab === 'inbox' && <InquiryInbox />}
          {activeTab === 'proposals' && <ProposalManager />}
          {activeTab === 'clients' && <ClientHistory proposals={proposals} inquiries={contacts} />}
        </div>
      </main>

      {/* Project Form Modal */}
      {isFormOpen && (
        <ProjectForm 
          initialData={editingProject || undefined}
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => {
            setStatus({ type: 'success', message: 'Project Catalog Updated!' })
            setTimeout(() => setStatus({ type: '', message: '' }), 5000)
          }}
        />
      )}

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-in fade-in"
        />
      )}
    </div>
  )
}
