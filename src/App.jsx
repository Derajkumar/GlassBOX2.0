import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  Hammer,
  ImagePlus,
  Layers3,
  LogOut,
  PackageCheck,
  Plus,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import Header from './components/Header'
import Landing from './components/Landing'
import AuthModal from './components/AuthModal'
import ProfileModal from './components/ProfileModal'
import CustomerWorkspace from './components/CustomerWorkspace'
import ArtisanWorkspace from './components/ArtisanWorkspace'
import ArtisanApplicationGate from './components/ArtisanApplicationGate'
import AdminPanel from './components/AdminPanel'
import OrderDetail from './components/OrderDetail'
import {
  ConfirmModal,
  PaymentModal,
  PortfolioModal,
  QuoteModal,
  ReviewModal,
} from './components/Modals'
import { Button, ToastRegion } from './components/ui'
import { isFirebaseConfigured } from './firebase/config'
import {
  acceptQuote,
  addPortfolioItem,
  advanceOrderStatus,
  cancelOrder,
  completeDemoPayment,
  createOrder,
  declineOrderAsArtisan,
  declineQuote,
  deletePortfolioItem,
  ensureUserProfile,
  logoutUser,
  markAllNotificationsRead,
  markNotificationRead,
  submitOrderReview,
  submitQuote,
  subscribeAdminStatus,
  subscribeAssignedOrders,
  subscribeCustomerOrders,
  subscribeMakers,
  subscribeMyPortfolio,
  subscribeNotifications,
  subscribeOpenOrders,
  subscribeOrder,
  subscribePublicPortfolio,
  subscribeUserProfile,
  updateOrderDetails,
  watchAuth,
  withdrawQuote,
} from './firebase/api'

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const parts = raw.split('/').filter(Boolean)
  if (parts[0] === 'customer') return { page: 'customer', tab: parts[1] || 'overview', orderId: null }
  if (parts[0] === 'artisan') return { page: 'artisan', tab: parts[1] || 'overview', orderId: null }
  if (parts[0] === 'admin') return { page: 'admin', tab: 'overview', orderId: null }
  if (parts[0] === 'order' && parts[1]) return { page: 'order', tab: 'overview', orderId: parts[1] }
  return { page: 'home', tab: 'overview', orderId: null }
}

function SideNav({
  role,
  isApprovedArtisan,
  isAdmin,
  tab,
  setTab,
  navigate,
  onOpenProfile,
  onLogout,
  counts,
}) {
  const activeRole = isApprovedArtisan ? role : 'customer'
  const items =
    activeRole === 'customer'
      ? [
          ['overview', 'Overview', Layers3, null],
          ['new', 'New request', Plus, null],
          ['orders', 'My orders', PackageCheck, counts.customerOrders || null],
        ]
      : [
          ['overview', 'Overview', Layers3, null],
          ['open', 'Open requests', Bell, counts.openRequests || null],
          ['active', 'Workbench', Hammer, counts.activeAssigned || null],
          ['portfolio', 'My portfolio', ImagePlus, counts.portfolio || null],
        ]

  return (
    <aside className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-[94px] rounded-2xl border border-sand-300 bg-ivory p-3 shadow-card">
        <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-taupe">
          {activeRole === 'customer' ? 'Customer space' : 'Maker studio'}
        </p>
        <nav className="space-y-1">
          {items.map(([id, label, Icon, badge]) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id)
                  navigate(activeRole, id)
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-espresso text-ivory shadow-sm'
                    : 'text-walnut hover:bg-sand-100 hover:text-espresso'
                }`}
              >
                <Icon size={16} />
                <span className="flex-1">{label}</span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-ivory/20 text-ivory' : 'bg-clay-50 text-clay-700'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="my-3 border-t border-sand-200" />

        <div className="space-y-1">
          {!isApprovedArtisan && (
            <button
              type="button"
              onClick={() => navigate('artisan')}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-clay-600 hover:bg-clay-50"
            >
              <Hammer size={16} />
              <span className="flex-1">Apply as Artisan</span>
              <ChevronRight size={14} className="opacity-50" />
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-walnut hover:bg-sand-100 hover:text-espresso"
            >
              <ShieldCheck size={16} /> Admin approvals
            </button>
          )}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-walnut hover:bg-sand-100 hover:text-espresso"
          >
            <Settings size={16} />
            <span className="flex-1">Profile</span>
            <ChevronRight size={14} className="opacity-40" />
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-walnut hover:bg-sand-100 hover:text-espresso"
          >
            <Layers3 size={16} /> Home gallery
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>
    </aside>
  )
}

function MobileWorkspaceTabs({ role, tab, setTab, navigate }) {
  const items =
    role === 'customer'
      ? [
          ['overview', 'Overview'],
          ['new', 'New'],
          ['orders', 'Orders'],
        ]
      : [
          ['overview', 'Overview'],
          ['open', 'Requests'],
          ['active', 'Bench'],
          ['portfolio', 'Portfolio'],
        ]
  return (
    <div className="mb-5 flex gap-1.5 overflow-x-auto rounded-full border border-sand-300 bg-sand-100 p-1 lg:hidden">
      {items.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => {
            setTab(id)
            navigate(role, id)
          }}
          className={`flex-1 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold transition ${
            tab === id ? 'bg-espresso text-ivory shadow-sm' : 'text-walnut'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export default function App() {
  const initialRoute = useMemo(() => parseHash(), [])
  const [page, setPage] = useState(initialRoute.page)
  const [role, setRole] = useState(initialRoute.page === 'artisan' ? 'artisan' : 'customer')
  const [customerTab, setCustomerTab] = useState(
    initialRoute.page === 'customer' ? initialRoute.tab : 'overview',
  )
  const [artisanTab, setArtisanTab] = useState(
    initialRoute.page === 'artisan' ? initialRoute.tab : 'overview',
  )
  const [orderId, setOrderId] = useState(initialRoute.orderId)

  // Auth & profile
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)

  // Live Firestore collections
  const [makers, setMakers] = useState([])
  const [publicPortfolio, setPublicPortfolio] = useState([])
  const [customerOrders, setCustomerOrders] = useState([])
  const [openOrders, setOpenOrders] = useState([])
  const [assignedOrders, setAssignedOrders] = useState([])
  const [myPortfolio, setMyPortfolio] = useState([])
  const [notifications, setNotifications] = useState([])
  const [activeOrderDoc, setActiveOrderDoc] = useState(null)

  // Modals
  const [authModal, setAuthModal] = useState({ open: false, portal: 'customer', mode: 'signup' })
  const [profileOpen, setProfileOpen] = useState(false)
  const [quoteModal, setQuoteModal] = useState({ open: false, order: null, existingQuote: null })
  const [paymentOrder, setPaymentOrder] = useState(null)
  const [reviewOrder, setReviewOrder] = useState(null)
  const [portfolioOpen, setPortfolioOpen] = useState(false)
  const [confirmState, setConfirmState] = useState(null)

  // Toasts
  const [toasts, setToasts] = useState([])
  const toastTimers = useRef(new Map())

  const isApprovedArtisan = profile?.artisanStatus === 'approved'

  const dismissToast = useCallback((id) => {
    const timer = toastTimers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      toastTimers.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (text, tone = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }])
      const timer = window.setTimeout(() => dismissToast(id), tone === 'error' ? 5500 : 3800)
      toastTimers.current.set(id, timer)
    },
    [dismissToast],
  )

  const navigate = useCallback((dest, subTab = null) => {
    setPage(dest)
    if (dest === 'customer') {
      setRole('customer')
      const next = subTab || 'overview'
      setCustomerTab(next)
      setOrderId(null)
      window.location.hash = `#/customer/${next}`
    } else if (dest === 'artisan') {
      setRole('artisan')
      const next = subTab || 'overview'
      setArtisanTab(next)
      setOrderId(null)
      window.location.hash = `#/artisan/${next}`
    } else if (dest === 'admin') {
      setOrderId(null)
      window.location.hash = '#/admin'
    } else if (dest === 'home') {
      setOrderId(null)
      window.location.hash = ''
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openOrder = useCallback((id) => {
    setOrderId(id)
    setPage('order')
    window.location.hash = `#/order/${id}`
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash()
      setPage(next.page)
      if (next.page === 'customer') {
        setRole('customer')
        setCustomerTab(next.tab)
        setOrderId(null)
      } else if (next.page === 'artisan') {
        setRole('artisan')
        setArtisanTab(next.tab)
        setOrderId(null)
      } else if (next.page === 'admin') {
        setOrderId(null)
      } else if (next.page === 'order' && next.orderId) {
        setOrderId(next.orderId)
      } else {
        setOrderId(null)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const u1 = subscribeMakers(setMakers, () => setMakers([]))
    const u2 = subscribePublicPortfolio(setPublicPortfolio, () => setPublicPortfolio([]))
    return () => {
      u1()
      u2()
    }
  }, [])

  useEffect(() => {
    return watchAuth((nextUser) => {
      setUser(nextUser)
      setAuthReady(true)
      if (nextUser) {
        ensureUserProfile(nextUser).catch(() => {})
      } else {
        setProfile(null)
        setIsAdmin(false)
        setCustomerOrders([])
        setOpenOrders([])
        setAssignedOrders([])
        setMyPortfolio([])
        setNotifications([])
        setActiveOrderDoc(null)
      }
    })
  }, [])

  // Profile, customer orders, notifications, admin status
  useEffect(() => {
    if (!user?.uid) return undefined
    const unsubs = [
      subscribeUserProfile(user.uid, (p) => {
        setProfile(p)
      }),
      subscribeAdminStatus(user.uid, setIsAdmin),
      subscribeCustomerOrders(user.uid, setCustomerOrders, () => {}),
      subscribeNotifications(user.uid, setNotifications, () => {}),
    ]
    return () => unsubs.forEach((u) => u())
  }, [user?.uid])

  // Artisan-only subscriptions: ONLY when admin-approved!
  useEffect(() => {
    if (!user?.uid || !isApprovedArtisan) {
      setOpenOrders([])
      setAssignedOrders([])
      setMyPortfolio([])
      return undefined
    }
    const unsubs = [
      subscribeOpenOrders(setOpenOrders, () => {}),
      subscribeAssignedOrders(user.uid, setAssignedOrders, () => {}),
      subscribeMyPortfolio(user.uid, setMyPortfolio, () => {}),
    ]
    return () => unsubs.forEach((u) => u())
  }, [user?.uid, isApprovedArtisan])

  // Force role back to customer if not an approved artisan
  useEffect(() => {
    if (profile && !isApprovedArtisan && role === 'artisan' && page !== 'artisan') {
      setRole('customer')
    }
  }, [profile, isApprovedArtisan, role, page])

  useEffect(() => {
    if (!orderId || !user?.uid) {
      setActiveOrderDoc(null)
      return undefined
    }
    return subscribeOrder(orderId, setActiveOrderDoc, () => setActiveOrderDoc(null))
  }, [orderId, user?.uid])

  const actor = useMemo(
    () =>
      user
        ? {
            uid: user.uid,
            displayName:
              profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Member',
            craft: profile?.craft || '',
            city: profile?.city || '',
          }
        : null,
    [user, profile],
  )

  const handleLogout = async () => {
    await logoutUser()
    navigate('home')
    toast('Signed out.')
  }

  const openAuth = (preferredPortal = 'customer', mode = 'signup') => {
    setAuthModal({ open: true, portal: preferredPortal, mode })
  }

  const availableOpenCount = openOrders.filter(
    (o) => o.customerId !== user?.uid && !(o.declinedBy || []).includes(user?.uid),
  ).length

  const activeOrder =
    activeOrderDoc ||
    customerOrders.find((o) => o.id === orderId) ||
    assignedOrders.find((o) => o.id === orderId) ||
    openOrders.find((o) => o.id === orderId) ||
    null

  const appMode = page === 'customer' || page === 'artisan' || page === 'order' || page === 'admin'

  return (
    <div className="min-h-screen text-espresso">
      {!isFirebaseConfigured && (
        <div className="border-b border-sand-300 bg-sand-100/90 px-5 py-2 text-center text-[11px] text-walnut">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle size={13} className="shrink-0 text-clay-600" />
            Local browser mode — customer/artisan separation & admin approval are active locally.
            Connect <code className="font-mono font-semibold text-espresso">VITE_FIREBASE_*</code>{' '}
            keys for live multi-device sync.
          </span>
        </div>
      )}

      <Header
        page={page}
        navigate={navigate}
        role={isApprovedArtisan ? role : 'customer'}
        setRole={setRole}
        user={user}
        profile={profile}
        isAdmin={isAdmin}
        notifications={notifications}
        onOpenAuth={openAuth}
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={handleLogout}
        onOpenOrder={openOrder}
        onMarkNotificationRead={(id) => markNotificationRead(id).catch(() => {})}
        onMarkAllRead={() => markAllNotificationsRead(notifications).catch(() => {})}
      />

      {page === 'home' ? (
        <Landing
          user={user}
          makers={makers}
          portfolio={publicPortfolio}
          navigate={navigate}
          onOpenAuth={openAuth}
        />
      ) : !authReady ? (
        <main className="mx-auto max-w-3xl px-5 py-24 text-center text-sm text-walnut">
          Loading your Glassbox workspace…
        </main>
      ) : !user ? (
        <main className="mx-auto max-w-xl px-5 py-24 text-center">
          <div className="editorial-card rounded-3xl p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-clay-600">
              Sign in required
            </p>
            <h1 className="font-display mt-2 text-3xl font-medium text-espresso">
              Open your Glassbox workspace.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-walnut">
              Sign in as a Customer to commission handmade pieces, or apply through the Artisan
              portal to become a verified maker.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button onClick={() => openAuth('customer', 'signup')}>Customer sign in</Button>
              <Button variant="secondary" onClick={() => openAuth('artisan', 'signup')}>
                Artisan portal
              </Button>
            </div>
          </div>
        </main>
      ) : (
        <main className="mx-auto flex max-w-7xl gap-7 px-5 py-7 lg:px-8 lg:py-9">
          {page !== 'admin' && (
            <SideNav
              role={role}
              isApprovedArtisan={isApprovedArtisan}
              isAdmin={isAdmin}
              tab={isApprovedArtisan && role === 'artisan' ? artisanTab : customerTab}
              setTab={isApprovedArtisan && role === 'artisan' ? setArtisanTab : setCustomerTab}
              navigate={navigate}
              onOpenProfile={() => setProfileOpen(true)}
              onLogout={handleLogout}
              counts={{
                customerOrders: customerOrders.filter((o) =>
                  ['New Request', 'Accepted', 'In Progress', 'Ready to Deliver'].includes(o.status),
                ).length,
                openRequests: availableOpenCount,
                activeAssigned: assignedOrders.filter((o) =>
                  ['Accepted', 'In Progress', 'Ready to Deliver'].includes(o.status),
                ).length,
                portfolio: myPortfolio.length,
              }}
            />
          )}

          <div className="min-w-0 flex-1">
            {appMode && (page === 'customer' || (page === 'artisan' && isApprovedArtisan)) && (
              <MobileWorkspaceTabs
                role={isApprovedArtisan && role === 'artisan' ? 'artisan' : 'customer'}
                tab={isApprovedArtisan && role === 'artisan' ? artisanTab : customerTab}
                setTab={isApprovedArtisan && role === 'artisan' ? setArtisanTab : setCustomerTab}
                navigate={navigate}
              />
            )}

            {page === 'customer' && (
              <CustomerWorkspace
                tab={customerTab}
                setTab={(next) => {
                  setCustomerTab(next)
                  window.location.hash = `#/customer/${next}`
                }}
                orders={customerOrders}
                toast={toast}
                onOpenOrder={openOrder}
                onPay={setPaymentOrder}
                onReview={setReviewOrder}
                onCreateOrder={async (payload) => {
                  try {
                    const id = await createOrder({
                      ...payload,
                      customerId: user.uid,
                      customerName: actor.displayName,
                    })
                    toast('Commission published! Verified artisans can quote now.')
                    return id
                  } catch (err) {
                    toast(err.message || 'Could not publish commission.', 'error')
                    throw err
                  }
                }}
                onUpdateOrder={async (id, payload) => {
                  try {
                    await updateOrderDetails(id, payload)
                    toast('Commission brief updated.')
                  } catch (err) {
                    toast(err.message || 'Could not update brief.', 'error')
                    throw err
                  }
                }}
                onAskCancel={(order) =>
                  setConfirmState({
                    title: 'Cancel this commission?',
                    message: `Cancel "${order.title}"? You can still view it in your history.`,
                    confirmLabel: 'Yes, cancel',
                    onConfirm: async () => {
                      await cancelOrder(order.id)
                      toast('Commission cancelled.')
                    },
                  })
                }
              />
            )}

            {page === 'artisan' &&
              (isApprovedArtisan ? (
                <ArtisanWorkspace
                  tab={artisanTab}
                  setTab={(next) => {
                    setArtisanTab(next)
                    window.location.hash = `#/artisan/${next}`
                  }}
                  user={user}
                  openOrders={openOrders}
                  assignedOrders={assignedOrders}
                  portfolio={myPortfolio}
                  onOpenOrder={openOrder}
                  onOpenQuote={(order, existingQuote = null) =>
                    setQuoteModal({ open: true, order, existingQuote })
                  }
                  onDeclineOrder={(order) =>
                    setConfirmState({
                      title: 'Pass on this request?',
                      message: `"${order.title}" will be hidden from your queue. Other artisans can still quote on it.`,
                      confirmLabel: 'Pass on request',
                      danger: false,
                      onConfirm: async () => {
                        await declineOrderAsArtisan(order.id, user.uid)
                        toast('Request removed from your queue.')
                      },
                    })
                  }
                  onAdvanceOrder={async (order, nextStatus) => {
                    try {
                      await advanceOrderStatus(order, nextStatus, actor)
                      toast(`Order moved to ${nextStatus}.`)
                    } catch (err) {
                      toast(err.message || 'Could not update order.', 'error')
                    }
                  }}
                  onAddPortfolio={() => setPortfolioOpen(true)}
                  onDeletePortfolio={(item) =>
                    setConfirmState({
                      title: 'Delete portfolio piece?',
                      message: `Remove "${item.title}" from your portfolio gallery?`,
                      confirmLabel: 'Delete piece',
                      onConfirm: async () => {
                        await deletePortfolioItem(item.id)
                        toast('Portfolio piece removed.')
                      },
                    })
                  }
                />
              ) : (
                <ArtisanApplicationGate
                  user={user}
                  profile={profile}
                  isAdmin={isAdmin}
                  toast={toast}
                  onGoCustomer={() => navigate('customer', 'overview')}
                  onOpenAdmin={() => navigate('admin')}
                />
              ))}

            {page === 'admin' &&
              (isAdmin ? (
                <AdminPanel
                  onBack={() => navigate(isApprovedArtisan ? role : 'customer', 'overview')}
                  toast={toast}
                />
              ) : (
                <div className="editorial-card rounded-2xl p-10 text-center">
                  <p className="font-display text-xl text-espresso">Admin access required</p>
                  <p className="mt-2 text-xs text-walnut">
                    Only designated Glassbox admins can approve artisan applications.
                  </p>
                  <Button className="mt-5" onClick={() => navigate('customer', 'overview')}>
                    Back to Customer workspace
                  </Button>
                </div>
              ))}

            {page === 'order' &&
              (activeOrder ? (
                <OrderDetail
                  order={activeOrder}
                  user={user}
                  profile={profile}
                  toast={toast}
                  onBack={() =>
                    navigate(
                      activeOrder.customerId === user.uid ? 'customer' : 'artisan',
                      activeOrder.customerId === user.uid ? 'orders' : 'active',
                    )
                  }
                  onOpenQuote={(order, existingQuote = null) =>
                    setQuoteModal({ open: true, order, existingQuote })
                  }
                  onAcceptQuote={async (order, quote, allQuotes) => {
                    try {
                      await acceptQuote(order, quote, actor, allQuotes)
                      toast(`Quote accepted! ${quote.artisanName} is assigned.`)
                    } catch (err) {
                      toast(err.message || 'Could not accept quote.', 'error')
                    }
                  }}
                  onDeclineQuote={async (order, quote) => {
                    try {
                      await declineQuote(order, quote, actor)
                      toast('Quote declined.')
                    } catch (err) {
                      toast(err.message || 'Could not decline quote.', 'error')
                    }
                  }}
                  onWithdrawQuote={async (id) => {
                    try {
                      await withdrawQuote(id, user.uid)
                      toast('Quote withdrawn.')
                    } catch (err) {
                      toast(err.message || 'Could not withdraw quote.', 'error')
                    }
                  }}
                  onAdvanceOrder={async (order, nextStatus) => {
                    try {
                      await advanceOrderStatus(order, nextStatus, actor)
                      toast(`Order moved to ${nextStatus}.`)
                    } catch (err) {
                      toast(err.message || 'Could not update order.', 'error')
                    }
                  }}
                  onCancelOrder={(order) =>
                    setConfirmState({
                      title: 'Cancel this commission?',
                      message: `Cancel "${order.title}"?`,
                      confirmLabel: 'Yes, cancel',
                      onConfirm: async () => {
                        await cancelOrder(order.id)
                        toast('Commission cancelled.')
                      },
                    })
                  }
                  onPay={setPaymentOrder}
                  onReview={setReviewOrder}
                />
              ) : (
                <div className="editorial-card rounded-2xl p-10 text-center">
                  <p className="font-display text-xl text-espresso">Order not found</p>
                  <p className="mt-2 text-xs text-walnut">
                    This commission may have been deleted or you don’t have access to it.
                  </p>
                  <Button className="mt-5" onClick={() => navigate('customer')}>
                    Return to workspace
                  </Button>
                </div>
              ))}
          </div>
        </main>
      )}

      <AuthModal
        open={authModal.open}
        initialPortal={authModal.portal}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={(chosenPortal, message) => {
          navigate(chosenPortal, 'overview')
          toast(message)
        }}
      />

      {user && (
        <ProfileModal
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          user={user}
          profile={profile}
          onOpenApplyArtisan={() => navigate('artisan')}
          toast={toast}
        />
      )}

      <QuoteModal
        open={quoteModal.open}
        order={quoteModal.order}
        existingQuote={quoteModal.existingQuote}
        onClose={() => setQuoteModal({ open: false, order: null, existingQuote: null })}
        onSubmit={async (payload) => {
          try {
            await submitQuote(quoteModal.order, actor, payload)
            toast(quoteModal.existingQuote ? 'Quote updated!' : 'Quote sent to customer!')
          } catch (err) {
            toast(err.message || 'Could not send quote.', 'error')
            throw err
          }
        }}
      />

      <PaymentModal
        open={Boolean(paymentOrder)}
        order={paymentOrder}
        onClose={() => setPaymentOrder(null)}
        onComplete={async (method) => {
          await completeDemoPayment(paymentOrder, method, actor)
          toast('Order completed in demo mode!')
        }}
      />

      <ReviewModal
        open={Boolean(reviewOrder)}
        order={reviewOrder}
        onClose={() => setReviewOrder(null)}
        onSubmit={async (payload) => {
          await submitOrderReview(reviewOrder, payload, actor)
          toast(`Thank you for your ${payload.rating}-star review!`)
        }}
      />

      <PortfolioModal
        open={portfolioOpen}
        onClose={() => setPortfolioOpen(false)}
        toast={toast}
        onSubmit={async (payload) => {
          try {
            await addPortfolioItem({
              ...payload,
              ownerId: user.uid,
              artisanName: actor.displayName,
            })
            toast('Published to your portfolio gallery!')
          } catch (err) {
            toast(err.message || 'Could not publish portfolio piece.', 'error')
            throw err
          }
        }}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        danger={confirmState?.danger ?? true}
        onConfirm={() => confirmState?.onConfirm?.()}
      />

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
