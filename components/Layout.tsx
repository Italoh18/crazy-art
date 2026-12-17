
import React, { useEffect, useState, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Users, Package, FileText, Menu, X, LogOut, ArrowLeft, Home, Instagram, Facebook, Mail, MessageCircle, Image as ImageIcon, Sparkles, ClipboardList, Building, Clock, Ticket, Fingerprint, User, MessageSquare, ChevronDown, LayoutGrid, TrendingUp, ShoppingCart, Layers, Scissors, ListChecks } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useData } from '../contexts/DataContext';
import { StickManCleaner } from './StickManCleaner';
import { CosmicPulseSystem } from './CosmicPulseSystem';
import { NotificationCenter } from './NotificationCenter';
import { VirtualAssistant } from './VirtualAssistant'; 
import { CookieConsent } from './CookieConsent';
import { PwaInstallPrompt } from './PwaInstallPrompt';
import MoldesTableModal from './MoldesTableModal';

export const Layout = ({ children }: { children?: React.ReactNode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [isClientMenuOpen, setIsClientMenuOpen] = React.useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false);
  const [legalModal, setLegalModal] = useState<'termos' | 'cookies' | 'privacidade' | null>(null);
  const [hasUnreadFeedbacks, setHasUnreadFeedbacks] = useState(false);
  const [isMoldesModalOpen, setIsMoldesModalOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { role, logout, currentCustomer } = useAuth();
  const { cartCount } = useCart();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (role !== 'admin') return;

    const checkFeedbacks = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const res = await fetch('/api/feedbacks', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data) ? data : [];
          const unread = items.some((f: any) => f.is_read === 0);
          setHasUnreadFeedbacks(unread);
        }
      } catch (e) {
        console.error("Erro ao verificar feedbacks na Sidebar:", e);
      }
    };

    checkFeedbacks();
    const interval = setInterval(checkFeedbacks, 45000);
    return () => clearInterval(interval);
  }, [role, location.pathname]);
  
  const CartButton = () => {
    if (role === 'admin') return null; // Admin doesn't need cart usually, but user asked for it in header. 
    // Actually, user said "no cabeçalho", didn't specify only client. 
    // But cart is for buying. Admin might not buy. 
    // Let's show it if they are not guest.
    
    return (
      <Link 
        to="/shop?action=cart" 
        className="relative p-2 text-zinc-400 hover:text-white transition hover:bg-white/10 rounded-full group"
      >
        <ShoppingCart size={20} className="group-hover:scale-110 transition-transform" />
        {cartCount > 0 && (
          <span className="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-black animate-in zoom-in">
            {cartCount}
          </span>
        )}
      </Link>
    );
  };
  
  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Fechar menu de usuário ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const timesFont = { fontFamily: '"Times New Roman", Times, serif' };

  // Fundo Impactante "Flare" SEM PARALLAX
  const BackgroundEffects = () => (
    <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none bg-background">
      <div className="absolute inset-0 bg-grid-pattern opacity-40"></div>
      <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] animate-spin-slow opacity-20">
        <div className="w-full h-full bg-flare-gradient blur-[100px] mix-blend-screen"></div>
      </div>
      <div className="absolute top-[10%] right-[10%] w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] mix-blend-screen animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-secondary/10 rounded-full blur-[140px] mix-blend-screen animate-float"></div>
      <div className="absolute inset-0 bg-radial-gradient from-transparent via-background/60 to-background opacity-90"></div>
    </div>
  );



  const Footer = () => (
    <footer className="glass-panel border-t-0 border-t-zinc-800/30 py-8 px-6 mt-auto w-full z-10 relative z-20 seasonal-target backdrop-blur-xl">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div className="flex flex-col text-center md:text-left">
            <h2 className="text-xl font-bold text-white mb-1 uppercase bg-clip-text text-transparent bg-crazy-gradient tracking-widest drop-shadow-sm" style={timesFont}>CRAZY ART</h2>
            <p className="text-zinc-500 text-xs tracking-wide">transformando ideias em realidade</p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=R.+Abdalla+Mamed%2C+288+-+Jardim+Nassim+Mamed%2C+Sert%C3%A3ozinho+-+SP%2C+14164-166"
              target="_blank" rel="noopener noreferrer"
              className="text-zinc-500 hover:text-white transition text-[11px] leading-snug mt-2"
            >
              R. Abdalla Mamed, 288 - Jardim Nassim Mamed<br />Sertãozinho - SP, 14164-166
            </a>
          </div>
          <div className="flex flex-col items-center">
            <div className="flex items-center space-x-6">
              {[
                { icon: MessageCircle, href: "https://wa.me/5516994142665" },
                { icon: Instagram, href: "https://instagram.com" },
                { icon: Facebook, href: "https://facebook.com" },
                { icon: Mail, href: "mailto:crazyartoficial@outlook.com" } 
              ].map((item, idx) => (
                <a 
                  key={idx}
                  href={item.href} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-zinc-400 hover:text-white transition-all hover:scale-125 hover:shadow-glow p-2.5 rounded-full hover:bg-white/10"
                >
                  <item.icon size={20} />
                </a>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-center md:items-end opacity-60">
            <p className="text-zinc-500 text-[10px] font-bold tracking-[0.2em] uppercase" style={timesFont}>CRAZY ART ® 2026</p>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest pt-4 border-t border-zinc-800/50">
            <button 
              onClick={() => setIsMoldesModalOpen(true)} 
              className="text-zinc-400 hover:text-primary transition flex items-center gap-1.5"
            >
              <Scissors size={12} className="text-primary" />
              Tabela de Moldes
            </button>
            <button onClick={() => setLegalModal('termos')} className="hover:text-white transition">Termos de Uso</button>
            <button onClick={() => setLegalModal('privacidade')} className="hover:text-white transition">Política de Privacidade</button>
            <button onClick={() => setLegalModal('cookies')} className="hover:text-white transition">Relatório de Cookies</button>
            <Link to="/politica-de-devolucao" className="hover:text-white transition">Política de Devolução</Link>
            <Link to="/baixar-app" className="hover:text-primary text-primary transition">Baixar Aplicativo</Link>
            <a href="https://wa.me/5516994142665" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">SAC</a>
        </div>
      </div>
    </footer>
  );

  const LegalModals = () => {
    return (
      <>
        <MoldesTableModal 
          isOpen={isMoldesModalOpen} 
          onClose={() => setIsMoldesModalOpen(false)} 
        />
        {legalModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col relative animate-in fade-in zoom-in duration-300 shadow-2xl">
              <button 
                onClick={() => setLegalModal(null)} 
                className="absolute right-4 top-4 text-zinc-500 hover:text-white transition z-10"
              >
                <X size={24} />
              </button>
              <div className="p-6 border-b border-zinc-800">
                <h3 className="text-xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-crazy-gradient">
                    {legalModal === 'termos' ? 'Termos de Uso' : legalModal === 'privacidade' ? 'Política de Privacidade' : 'Relatório de Cookies'}
                </h3>
              </div>
          <div className="p-6 overflow-y-auto custom-scrollbar text-zinc-400 text-sm space-y-4">
            {legalModal === 'termos' && (
              <>
                <p><strong>1. ACEITAÇÃO DOS TERMOS</strong></p>
                <p>Ao acessar e utilizar a Crazy Art, você concorda com os presentes Termos de Uso. Se você não concorda com qualquer parte destes termos, você não poderá acessar o serviço.</p>
                <p><strong>2. USO DOS SERVIÇOS</strong></p>
                <p>Os serviços de vetorização, montagem de molde, e matrizes de bordados estão sujeitos a disponibilidade e capacidade de entrega. Os prazos informados podem variar dependendo da demanda.</p>
                <p><strong>3. PROPRIEDADE INTELECTUAL E DIREITOS AUTORAIS</strong></p>
                <p>Você é o único responsável pelos arquivos e imagens enviados, garantindo que possui os direitos de uso sobre as artes anexadas. A Crazy Art se exime de responsabilidades por violações de direitos de terceiros.</p>
                <p><strong>4. POLÍTICA DE SERVIÇOS E ESTORNOS</strong></p>
                <p>Por se tratarem de serviços digitais personalizados, o desenvolvimento não garante devoluções após a prestação inicial e entrega digital do produto, salvo em casos de defeito ou falha incontestável de nossa parte.</p>
              </>
            )}
            {legalModal === 'privacidade' && (
              <>
                <p><strong>1. COLETA DE DADOS</strong></p>
                <p>Coletamos informações como nome, e-mail e dados de contato quando você se cadastra ou realiza um pedido para fornecer o serviço solicitado.</p>
                <p><strong>2. USO DE SUAS INFORMAÇÕES</strong></p>
                <p>Seus dados são usados estritamente para comunicação, execução da prestação do serviço solicitado e melhoria da nossa plataforma. Não comercializamos dados de usuários para terceiros em nenhuma hipótese.</p>
                <p><strong>3. RETENÇÃO E PROTEÇÃO</strong></p>
                <p>Armazenamos suas informações em provedores de nuvem de forma segura, com acesso restrito e autenticação devida, seguindo rigorosamente as diretrizes da Lei Geral de Proteção de Dados (LGPD).</p>
                <p><strong>4. SEUS DIREITOS (LGPD)</strong></p>
                <p>De acordo com a Lei Geral de Proteção de Dados brasileira (Lei 13.709/2018), você possui o direito de solicitar acesso às suas informações, solicitar alteração, ou requerir deleção, desde que não conflite com obrigações legais da nossa prestação frente ao serviço adquirido.</p>
              </>
            )}
            {legalModal === 'cookies' && (
              <>
                <p><strong>1. O QUE SÃO COOKIES?</strong></p>
                <p>Cookies são pequenos arquivos de texto salvos em seu navegador para melhorar a agilidade e experiência enquanto utiliza a plataforma Crazy Art.</p>
                <p><strong>2. COMO USAMOS</strong></p>
                <p>Utilizamos apenas cookies essenciais/estritamente necessários. Eles são úteis para manter sua sessão conectada com segurança, para funcionalidade do carrinho de compras e para registrar se o aviso de consentimento da LGPD foi aceito.</p>
                <p><strong>3. GERENCIAMENTO DE COOKIES</strong></p>
                <p>A maioria dos navegadores permite que você gerencie ou bloqueie os cookies. Você pode limpar ou modificar seu consentimento através das configurações de privacidade de seu navegador a qualquer momento. Tenha em mente que o bloqueio pode afetar as funções de login e carrinho do nosso sistema.</p>
              </>
            )}
          </div>
          <div className="p-4 border-t border-zinc-800 flex justify-end">
            <button onClick={() => setLegalModal(null)} className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg font-bold transition">FECHAR</button>
          </div>
        </div>
      </div>
      )}
    </>
    );
  };

  if (role === 'guest') {
    return (
      <div className="flex flex-col min-h-screen relative selection:bg-primary/30 selection:text-white overflow-x-hidden">
        <BackgroundEffects />
        <StickManCleaner />
        <CosmicPulseSystem />
        <CookieConsent /> {/* Aviso LGPD */}
        <PwaInstallPrompt />
        <main 
          key={location.pathname} 
          className="flex-1 animate-page-enter"
          onAnimationEnd={(e) => {
            (e.currentTarget as HTMLElement).classList.remove('animate-page-enter');
          }}
        >
            {children}
        </main>
        <VirtualAssistant />
        <Footer />
        <LegalModals />
      </div>
    );
  }

  const adminNavItems = [
    { name: 'Dashboard', path: '/', icon: Home },
    { name: 'Pedidos', path: '/orders', icon: ClipboardList }, 
    { name: 'Clientes', path: '/customers', icon: Users },
    { name: 'Lista Pública', path: '/admin-public-lists', icon: ListChecks },
    { name: 'Produtos', path: '/products', icon: Package },
    { name: 'Cupons', path: '/coupons', icon: Ticket }, 
    { name: 'Carrossel', path: '/carousel-manager', icon: ImageIcon },
    { name: 'Financeiro', path: '/dre', icon: FileText },
    { name: 'Empresas que Confiam', path: '/trusted-companies', icon: Building },
    { name: 'Templates E-mail', path: '/email-templates', icon: Mail }, 
    { name: 'Identidade', path: '/identity', icon: Fingerprint },
    { name: 'Moldes', path: '/moldes', icon: Scissors },
    { name: 'Feedbacks', path: '/feedbacks', icon: MessageSquare },
    { name: 'Mockup 2D', path: '/admin-mockup-soon', icon: Layers },
  ];

  const isActive = (path: string) => {
      if (path === '/' && location.pathname !== '/') return false;
      return location.pathname.startsWith(path);
  };

  if (role === 'client') {
    const isHomePage = location.pathname === '/';

    return (
        <div className="min-h-screen flex flex-col relative selection:bg-primary/30 selection:text-white overflow-x-hidden">
            <BackgroundEffects />
            <StickManCleaner />
            <CosmicPulseSystem />
            <CookieConsent /> {/* Aviso LGPD */}
            <PwaInstallPrompt />
            
            {/* Oculta o cabeçalho do layout se estiver na home, pois a home tem o próprio cabeçalho */}
            {!isHomePage && (
                <header className="fixed top-0 left-0 w-full z-50 h-20 px-6 grid grid-cols-3 items-center bg-black/80 backdrop-blur-md border-b border-white/5 transition-all duration-300">
                    <div className="flex justify-start items-center gap-2">
                        <Link to="/" className="text-zinc-400 hover:text-white transition p-2 hover:bg-white/10 rounded-full">
                            <ArrowLeft size={20} />
                        </Link>
                        <button onClick={() => setIsClientMenuOpen(true)} className="text-zinc-300 md:hidden p-2 hover:bg-white/10 rounded-full transition">
                            <Menu size={24} />
                        </button>
                    </div>
                    
                    <div className="flex justify-center items-center">
                        <Link to="/">
                             <h1 className="text-2xl font-bold tracking-[0.15em] bg-clip-text text-transparent bg-crazy-gradient text-center whitespace-nowrap uppercase drop-shadow-sm" style={timesFont}>CRAZY ART</h1>
                        </Link>
                    </div>
                    
                    <div className="flex justify-end items-center gap-4">
                        <div className="hidden md:flex items-center space-x-6" ref={userMenuRef}>
                            <CartButton />
                            <NotificationCenter />
                            
                            <div className="relative">
                                <button 
                                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                                    className="flex items-center gap-3 px-4 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all active:scale-95 group"
                                >
                                    <div className="w-8 h-8 rounded-full bg-crazy-gradient flex items-center justify-center border border-white/20">
                                        <User size={16} className="text-white" />
                                    </div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider hidden sm:inline">
                                        Olá, {currentCustomer?.name.split(' ')[0]}
                                    </span>
                                    <ChevronDown size={16} className={`text-zinc-500 transition-transform duration-300 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Dropdown Menu */}
                                {isUserMenuOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-56 bg-[#18181b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[100] animate-scale-in origin-top-right ring-1 ring-white/5">
                                        <div className="p-4 border-b border-white/5 bg-white/[0.02]">
                                            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Sua Conta</p>
                                            <p className="text-xs font-bold text-white truncate mt-1">{currentCustomer?.name}</p>
                                        </div>
                                        <div className="p-2 bg-[#18181b]">
                                            <Link 
                                                to="/minha-area"
                                                onClick={() => setIsUserMenuOpen(false)}
                                                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                                            >
                                                <User size={18} className="text-primary" />
                                                Minha Área
                                            </Link>
                                            <Link 
                                                to="/my-orders"
                                                onClick={() => setIsUserMenuOpen(false)}
                                                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                                            >
                                                <ClipboardList size={18} className="text-emerald-500" />
                                                Meus Pedidos
                                            </Link>
                                            <Link 
                                                to="/statement"
                                                onClick={() => setIsUserMenuOpen(false)}
                                                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                                            >
                                                <TrendingUp size={18} className="text-blue-500" />
                                                Extrato
                                            </Link>
                                            <button 
                                                onClick={() => {
                                                    setIsUserMenuOpen(false);
                                                    handleLogout();
                                                }}
                                                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/5 transition-all text-sm font-medium"
                                            >
                                                <LogOut size={18} />
                                                Sair
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-4 md:hidden">
                            <CartButton />
                            <NotificationCenter />
                        </div>
                    </div>
                </header>
            )}

            {isClientMenuOpen && (
                <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col justify-center items-center gap-8 animate-fade-in md:hidden">
                    <button onClick={() => setIsClientMenuOpen(false)} className="absolute top-6 right-6 text-zinc-500 hover:text-white p-2">
                        <X size={32} />
                    </button>
                    
                    <div className="flex flex-col items-center gap-2 mb-4">
                        <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center border border-zinc-800">
                            <User size={40} className="text-primary" />
                        </div>
                        <span className="text-xl font-bold text-white">{currentCustomer?.name}</span>
                    </div>

                    <Link to="/minha-area" onClick={() => setIsClientMenuOpen(false)} className="text-2xl font-bold text-primary uppercase tracking-widest">Minha Área</Link>
                    <Link to="/my-orders" onClick={() => setIsClientMenuOpen(false)} className="text-2xl font-bold text-emerald-500 uppercase tracking-widest">Meus Pedidos</Link>
                    <Link to="/statement" onClick={() => setIsClientMenuOpen(false)} className="text-2xl font-bold text-blue-500 uppercase tracking-widest">Extrato</Link>
                    <Link to="/shop" onClick={() => setIsClientMenuOpen(false)} className="text-2xl font-bold text-white uppercase tracking-widest">Loja</Link>
                    
                    <button onClick={handleLogout} className="text-xl font-bold text-red-500 uppercase tracking-widest flex items-center gap-2 mt-8">
                        <LogOut size={20} /> Sair
                    </button>
                </div>
            )}

            <main 
              key={location.pathname} 
              className={`flex-1 ${!isHomePage ? 'pt-24 p-6 max-w-7xl mx-auto w-full' : ''} animate-page-enter`}
              onAnimationEnd={(e) => {
                (e.currentTarget as HTMLElement).classList.remove('animate-page-enter');
              }}
            >
                {children}
            </main>
            <VirtualAssistant />
            <Footer />
            <LegalModals />
        </div>
    );
  }

  // Layout ADMIN
  return (
    <div className="flex h-screen overflow-hidden text-text relative selection:bg-primary/30 selection:text-white">
      <BackgroundEffects />
      <StickManCleaner />
      <CosmicPulseSystem />
      <VirtualAssistant />
      <CookieConsent /> {/* Aviso LGPD */}
      <PwaInstallPrompt />
      
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-md transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-40 w-72 glass-panel border-r border-white/5 transform transition-transform duration-500 cubic-bezier(0.32, 0.72, 0, 1)
        lg:translate-x-0 lg:static lg:inset-0 lg:h-full
        flex flex-col h-full
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-center h-24 px-6 border-b border-white/5 bg-white/[0.02] gap-3">
          <img src="/logo.png" alt="Crazy Art" className="h-10 w-auto object-contain" />
          <span className="text-xl font-bold font-heading tracking-wider text-transparent bg-clip-text bg-crazy-gradient" style={timesFont}>CRAZY ART</span>
          
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-6 right-4 text-zinc-400 hover:text-white transition-transform hover:rotate-90">
            <X size={24} />
          </button>
        </div>
        
        <nav className="p-4 space-y-2 flex-1 mt-4 overflow-y-auto custom-scrollbar">
          <p className="px-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 ml-1 opacity-70">Menu Principal</p>
          {adminNavItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${
                  active
                    ? 'text-white bg-white/10 border border-white/10 shadow-[0_0_15px_rgba(0,0,0,0.3)]'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white hover:pl-5'
                }`}
              >
                {active && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-crazy-gradient rounded-r-full shadow-[0_0_10px_#f59e0b]"></div>
                )}
                <item.icon size={20} className={`relative z-10 transition-transform duration-300 ${active ? 'text-primary scale-110 drop-shadow-md' : 'group-hover:text-zinc-200'}`} />
                <span className={`relative z-10 font-medium tracking-wide flex items-center justify-between w-full ${active ? 'font-semibold' : ''}`}>
                  <span>{item.name}</span>
                  {item.name === 'Feedbacks' && hasUnreadFeedbacks && (
                    <span className="relative flex h-2.5 w-2.5 mr-1 flex-shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 shadow-[0_0_8px_#ef4444]"></span>
                    </span>
                  )}
                </span>
                
                <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5 bg-white/[0.02]">
            <button 
                onClick={handleLogout}
                className="flex items-center space-x-3 px-4 py-3.5 w-full text-zinc-400 hover:text-red-400 hover:bg-red-500/5 rounded-xl transition-all duration-300 group border border-transparent hover:border-red-500/20"
            >
                <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
                <span className="font-medium">Sair do Sistema</span>
            </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden relative">
        <header className="flex items-center justify-between h-20 px-8 glass-panel border-b border-white/5 z-20 sticky top-0 backdrop-blur-xl">
            <div className="flex items-center">
                <button onClick={() => setIsSidebarOpen(true)} className="text-zinc-400 hover:text-white lg:hidden hover:scale-110 transition mr-4">
                <Menu size={24} />
                </button>
                <div className="hidden sm:block animate-page-enter">
                    <h2 className="text-lg font-bold text-white font-heading tracking-wide">Visão Geral</h2>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <p className="text-xs text-zinc-500">Sistema Online</p>
                    </div>
                </div>
            </div>
            
            <div className="flex items-center gap-3 lg:hidden">
              <img src="/logo.png" alt="Crazy Art" className="h-8 w-auto object-contain" />
              <span className="text-lg font-bold font-heading tracking-wider text-transparent bg-clip-text bg-crazy-gradient">CRAZY ART</span>
            </div>
            
            <div className="flex items-center gap-4">
                <CartButton />
                <NotificationCenter />
                <div className="flex flex-col items-end mr-2 hidden sm:block">
                  <span className="text-xs font-bold text-white">Administrador</span>
                  <span className="text-[10px] text-zinc-500">Acesso Total</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-zinc-800 to-black border border-white/10 flex items-center justify-center shadow-lg hover:shadow-primary/20 transition-all duration-300 cursor-pointer hover:scale-105 group">
                    <span className="font-bold text-primary group-hover:text-white transition-colors">AD</span>
                </div>
            </div>
        </header>

        <main 
          key={location.pathname} 
          className="flex-1 overflow-x-hidden overflow-y-auto p-6 scroll-smooth animate-page-enter"
          onAnimationEnd={(e) => {
            (e.currentTarget as HTMLElement).classList.remove('animate-page-enter');
          }}
        >
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
          <div className="max-w-7xl mx-auto mt-10">
              <Footer />
          </div>
        </main>
        <LegalModals />
      </div>
    </div>
  );
};
