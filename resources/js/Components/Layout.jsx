import { useState, useEffect } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import ViewAsMemberModal from './ViewAsMemberModal';
import LanguageSwitch from './LanguageSwitch';
import { __, __x, locale } from '../i18n';

// Icons of the top menu (Heroicons outline paths).
const ICONS = {
    card: 'M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2',
    home: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    members: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
    profile: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
    attendance: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
    trainings: 'M13 10V3L4 14h7v7l9-11h-7z',
    payments: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
    news: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z',
    documents: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    polls: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    directory: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
    achievements: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z',
};

// Staff pages under "More" in the top menu (all of them stay in the side menu).
const MORE_LINKS = [
    { href: '/news', label: __('News'), icon: ICONS.news },
    { href: '/documents', label: __('Documents'), icon: ICONS.documents },
    { href: '/polls', label: __('Polls'), icon: ICONS.polls },
    { href: '/directory', label: __('Members directory'), icon: ICONS.directory },
    { href: '/ledger', label: __('Ledger'), icon: 'M9 17v-2a4 4 0 014-4h6m-6 0V7a4 4 0 00-4-4H5a2 2 0 00-2 2v14a2 2 0 002 2h4m6-12l4 4-4 4' },
    { href: '/custom-payments', label: __('Custom payments'), icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z' },
    { href: '/notes', label: __('Notes'), icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z' },
    { href: '/tools', label: __('Tools'), icon: 'M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085' },
    { href: '/join-requests', label: __('Join Requests'), icon: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z' },
];

const TOP_LINK_CLASS = 'flex items-center px-3 py-2 text-gray-800 font-medium whitespace-nowrap hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors';

function Icon({ d, className = 'w-5 h-5' }) {
    return (
        <svg className={`${className} shrink-0`} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
            <path d={d} />
        </svg>
    );
}

// Top-menu link. Icons show only on wide screens, so all items fit from 1024 px.
function TopLink({ href, icon, children }) {
    return (
        <Link href={href} className={TOP_LINK_CLASS}>
            <Icon d={icon} className="hidden xl:block w-5 h-5 mr-2" />
            {children}
        </Link>
    );
}

export default function Layout({ children }) {
    const { auth, clubName, flash, pendingJoinRequests = 0, onesignalAppId, impersonating } = usePage().props;
    const [menuOpen, setMenuOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const [showViewAs, setShowViewAs] = useState(false);

    const toggleMenu = () => {
        setMenuOpen(!menuOpen);
    };

    const closeMenu = () => {
        setMenuOpen(false);
    };

    const handleLogout = () => {
        router.post('/logout');
    };

    // Only admin and superuser can manage - if no role, treat as regular user
    const userRole = auth.user?.role?.name || 'user';
    const canManage = userRole === 'admin' || userRole === 'superuser';
    const isAdmin = userRole === 'admin';
    // Coaches see the member list (view only) next to their own profile; no admin functions.
    const seesMembers = canManage || userRole === 'coach';
    // Anyone with a linked member profile (admins and superusers too) has a card.
    const hasCard = !!auth.user?.hasMember;

    // Identify the logged-in user to OneSignal so we can target push at them.
    // Admins/superusers get a `staff` tag (used to notify on new join requests)
    // and are prompted to opt in to notifications.
    useEffect(() => {
        // Never register this browser for push as a member the admin is viewing as.
        if (!onesignalAppId || !auth.user || impersonating) return;

        window.OneSignalDeferred = window.OneSignalDeferred || [];
        window.OneSignalDeferred.push(async (OneSignal) => {
            // Associate this user + tags only once there's a REAL push
            // subscription (opted in AND a token exists). Gating on notification
            // permission alone isn't enough — permission can be granted while the
            // token is still empty, which makes OneSignal's /users call post an
            // empty token, 400, and pause its operation queue.
            const identify = async () => {
                const ps = OneSignal.User.PushSubscription;
                if (!ps.optedIn || !ps.token) return;
                try {
                    // Prefix so external_id is never a bare number (OneSignal
                    // rejects those). Must match the backend targeting prefix.
                    await OneSignal.login(`motion-user-${auth.user.id}`);
                    OneSignal.User.setLanguage(locale);
                    await OneSignal.User.addTags({ role: userRole, staff: canManage ? '1' : '0' });
                    // Tell the server this user gets push (once a day), so a browser tab opened
                    // from a link doesn't ask them to turn notifications on again.
                    const today = new Date().toDateString();
                    if (localStorage.getItem('pushSeenDay') !== `${auth.user.id}:${today}`) {
                        const token = document.querySelector('meta[name="csrf-token"]')?.content;
                        const res = await fetch('/push/seen', {
                            method: 'POST',
                            credentials: 'same-origin',
                            headers: { 'X-CSRF-TOKEN': token || '', 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
                        });
                        if (res.ok) localStorage.setItem('pushSeenDay', `${auth.user.id}:${today}`);
                    }
                } catch (e) {
                    // Non-fatal: push is a progressive enhancement.
                    console.warn('OneSignal identify failed', e);
                }
            };

            OneSignal.User.PushSubscription.addEventListener('change', identify);
            await identify(); // covers the already-subscribed case

            // A push that arrives (or is tapped) while the app is open: refresh what the page shows.
            if (!window.__clubmotionPushRefresh) {
                window.__clubmotionPushRefresh = true;
                const signal = () => window.dispatchEvent(new Event('clubmotion:push'));
                OneSignal.Notifications.addEventListener('foregroundWillDisplay', signal);
                OneSignal.Notifications.addEventListener('click', signal);
            }

            // Prompt any logged-in user who hasn't opted in yet. Staff need it
            // for join-request alerts; members need it to receive club messages.
            if (!OneSignal.User.PushSubscription.optedIn) {
                await OneSignal.Slidedown.promptPush();
            }
        });
    }, [onesignalAppId, auth.user?.id, userRole, canManage, impersonating]);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-md fixed top-0 left-0 right-0 z-50">
                <div className="mx-auto px-4">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo */}
                        <Link href="/" className="shrink-0 text-xl font-bold text-gray-800">
                            {clubName || 'ClubMotion'}
                        </Link>

                        {/* Desktop Navigation from large screens; smaller screens use the side menu */}
                        <nav className="hidden lg:flex flex-1 min-w-0 items-center gap-0.5 ml-4">
                            <TopLink href="/" icon={ICONS.home}>{__('Home')}</TopLink>
                            {seesMembers && <TopLink href="/members" icon={ICONS.members}>{__('Members')}</TopLink>}
                            {!canManage && <TopLink href="/my-profile" icon={ICONS.profile}>{__('My Profile')}</TopLink>}
                            <TopLink href="/attendance" icon={ICONS.attendance}>{__('Attendance')}</TopLink>
                            <TopLink href="/trainings" icon={ICONS.trainings}>{__('Trainings')}</TopLink>
                            <TopLink href={canManage ? '/payments' : '/my-payments'} icon={ICONS.payments}>{canManage ? __('Payments') : __('My Payments')}</TopLink>
                            <TopLink href="/achievements" icon={ICONS.achievements}>{__('Achievements')}</TopLink>

                            {canManage && (
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setMoreOpen(!moreOpen)}
                                        className={`${TOP_LINK_CLASS} ${moreOpen ? 'bg-blue-50 text-blue-600' : ''}`}
                                    >
                                        {__('More')}
                                        {pendingJoinRequests > 0 && (
                                            <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold rounded-full bg-red-600 text-white">
                                                {pendingJoinRequests}
                                            </span>
                                        )}
                                        <svg className="w-4 h-4 ml-1 text-gray-500" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </button>
                                    {moreOpen && (
                                        <>
                                            <div className="fixed inset-0 z-10" onClick={() => setMoreOpen(false)}></div>
                                            <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20">
                                                {MORE_LINKS.map((l) => (
                                                    <Link
                                                        key={l.href}
                                                        href={l.href}
                                                        onClick={() => setMoreOpen(false)}
                                                        className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600"
                                                    >
                                                        <Icon d={l.icon} className="w-5 h-5" />
                                                        {l.label}
                                                        {l.href === '/join-requests' && pendingJoinRequests > 0 && (
                                                            <span className="ml-auto inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-red-600 text-white">
                                                                {pendingJoinRequests}
                                                            </span>
                                                        )}
                                                    </Link>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </nav>

                        {/* Right Side: User Menu + Hamburger */}
                        <div className="flex shrink-0 items-center gap-2">
                            {/* User Menu - Desktop */}
                            <div className="hidden lg:relative lg:block">
                                <button
                                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                                    className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                                        {auth.user?.name?.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="hidden xl:inline text-sm font-medium text-gray-700 max-w-[10rem] truncate">{auth.user?.name}</span>
                                    <svg className="w-4 h-4 text-gray-500" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                        <path d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Dropdown */}
                                {userMenuOpen && (
                                    <>
                                        <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)}></div>
                                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20">
                                            <div className="px-4 py-3 border-b border-gray-200">
                                                <p className="text-sm font-medium text-gray-900">{auth.user?.name}</p>
                                                <p className="text-xs text-gray-500">{auth.user?.email}</p>
                                                <p className="text-xs text-blue-600 font-medium mt-1 capitalize">{__(auth.user?.role?.name || '')}</p>
                                            </div>
                                            {hasCard && (
                                                <Link
                                                    href="/my-card"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.card} className="w-4 h-4" />
                                                    {__('Show Card')}
                                                </Link>
                                            )}
                                            {hasCard && canManage && (
                                                <Link
                                                    href="/my-profile"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.profile} className="w-4 h-4" />
                                                    {__('My Profile')}
                                                </Link>
                                            )}
                                            {hasCard && canManage && (
                                                <Link
                                                    href="/my-payments"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.payments} className="w-4 h-4" />
                                                    {__('My Payments')}
                                                </Link>
                                            )}
                                            {!canManage && (
                                                <Link
                                                    href="/news"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.news} className="w-4 h-4" />
                                                    {__('News')}
                                                </Link>
                                            )}
                                            {!canManage && (
                                                <Link
                                                    href="/documents"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.documents} className="w-4 h-4" />
                                                    {__('Documents')}
                                                </Link>
                                            )}
                                            {!canManage && (
                                                <Link
                                                    href="/polls"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.polls} className="w-4 h-4" />
                                                    {__('Polls')}
                                                </Link>
                                            )}
                                            {!canManage && (
                                                <Link
                                                    href="/directory"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <Icon d={ICONS.directory} className="w-4 h-4" />
                                                    {__('Members directory')}
                                                </Link>
                                            )}
                                            {isAdmin && !impersonating && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setUserMenuOpen(false); setShowViewAs(true); }}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <svg className="w-4 h-4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                    {__('View as member')}
                                                </button>
                                            )}
                                            {canManage && (
                                                <Link
                                                    href="/settings"
                                                    onClick={() => setUserMenuOpen(false)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                                                >
                                                    <svg className="w-4 h-4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    </svg>
                                                    {__('Settings')}
                                                </Link>
                                            )}
                                            {!impersonating && <LanguageSwitch className="my-2" />}
                                            <button
                                                onClick={handleLogout}
                                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                                            >
                                                <svg className="w-4 h-4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                                </svg>
                                                {__('Logout')}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Hamburger Button - Visible ONLY on Mobile */}
                            <button
                                onClick={toggleMenu}
                                className={`lg:hidden p-2 rounded-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
                                aria-label={__('Toggle menu')}
                            >
                                <svg
                                    className="w-6 h-6"
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    {menuOpen ? (
                                        <path d="M6 18L18 6M6 6l12 12" />
                                    ) : (
                                        <path d="M4 6h16M4 12h16M4 18h16" />
                                    )}
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile Sidebar Menu */}
            <aside
                className={`lg:hidden fixed top-0 left-0 bottom-0 w-64 overflow-y-auto overscroll-contain bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-40 ${
                    menuOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="pt-16 pb-8 px-4">
                    <nav className="space-y-2">
                        {hasCard && (
                            <Link
                                href="/my-card"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                                </svg>
                                {__('Show Card')}
                            </Link>
                        )}

                        <Link
                            href="/"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                            </svg>
                            {__('Home')}
                        </Link>

                        {seesMembers && (
                            <Link
                                href="/members"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                {__('Members')}
                            </Link>
                        )}
                        {(!canManage || hasCard) && (
                            <Link
                                href="/my-profile"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                {__('My Profile')}
                            </Link>
                        )}

                        <Link
                            href="/attendance"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                            </svg>
                            {__('Attendance')}
                        </Link>

                        <Link
                            href="/trainings"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            {__('Trainings')}
                        </Link>

                        <Link
                            href={canManage ? '/payments' : '/my-payments'}
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                            </svg>
                            {canManage ? __('Payments') : __('My Payments')}
                        </Link>

                        {canManage && hasCard && (
                            <Link
                                href="/my-payments"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <Icon d={ICONS.payments} className="w-5 h-5 mr-3" />
                                {__('My Payments')}
                            </Link>
                        )}

                        <Link
                            href="/achievements"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                            </svg>
                            {__('Achievements')}
                        </Link>

                        <Link
                            href="/news"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <Icon d={ICONS.news} className="w-5 h-5 mr-3" />
                            {__('News')}
                        </Link>

                        <Link
                            href="/documents"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <Icon d={ICONS.documents} className="w-5 h-5 mr-3" />
                            {__('Documents')}
                        </Link>

                        <Link
                            href="/polls"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <Icon d={ICONS.polls} className="w-5 h-5 mr-3" />
                            {__('Polls')}
                        </Link>

                        <Link
                            href="/directory"
                            onClick={closeMenu}
                            className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        >
                            <Icon d={ICONS.directory} className="w-5 h-5 mr-3" />
                            {__('Members directory')}
                        </Link>

                        {canManage && (
                            <Link
                                href="/ledger"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M9 17v-2a4 4 0 014-4h6m-6 0V7a4 4 0 00-4-4H5a2 2 0 00-2 2v14a2 2 0 002 2h4m6-12l4 4-4 4" />
                                </svg>
                                {__('Ledger')}
                            </Link>
                        )}

                        {canManage && (
                            <Link
                                href="/custom-payments"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                {__('Custom payments')}
                            </Link>
                        )}

                        {canManage && (
                            <Link
                                href="/notes"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                {__('Notes')}
                            </Link>
                        )}

                        {canManage && (
                            <Link
                                href="/tools"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085" />
                                </svg>
                                {__('Tools')}
                            </Link>
                        )}

                        {canManage && (
                            <Link
                                href="/join-requests"
                                onClick={closeMenu}
                                className="flex items-center px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                </svg>
                                {__('Join Requests')}
                                {pendingJoinRequests > 0 && (
                                    <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-red-600 text-white">
                                        {pendingJoinRequests}
                                    </span>
                                )}
                            </Link>
                        )}

                        {/* Mobile User Info & Logout */}
                        <div className="mt-6 pt-6 border-t border-gray-200">
                            <div className="px-4 py-3 bg-gray-50 rounded-lg mb-3">
                                <p className="text-sm font-medium text-gray-900">{auth.user?.name}</p>
                                <p className="text-xs text-gray-500">{auth.user?.email}</p>
                                <p className="text-xs text-blue-600 font-medium mt-1 capitalize">{__(auth.user?.role?.name || '')}</p>
                            </div>
                            {isAdmin && !impersonating && (
                                <button
                                    type="button"
                                    onClick={() => { closeMenu(); setShowViewAs(true); }}
                                    className="flex items-center w-full px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                                >
                                    <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                    {__('View as member')}
                                </button>
                            )}
                            {canManage && (
                                <Link
                                    href="/settings"
                                    onClick={closeMenu}
                                    className="flex items-center w-full px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                                >
                                    <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                        <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    {__('Settings')}
                                </Link>
                            )}
                            {!impersonating && <LanguageSwitch className="my-2" />}
                            <button
                                onClick={handleLogout}
                                className="flex items-center w-full px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 mr-3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                {__('Logout')}
                            </button>
                        </div>
                    </nav>
                </div>
            </aside>

            {/* Overlay - Mobile Only */}
            {menuOpen && (
                <div
                    className={`lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30`}
                    onClick={closeMenu}
                />
            )}

            {showViewAs && <ViewAsMemberModal onClose={() => setShowViewAs(false)} />}

            {/* Main Content */}
            <main className="pt-20 px-4 pb-4 mx-auto">
                {impersonating && (
                    <div className="mb-4 p-3 bg-amber-100 border border-amber-300 rounded-lg flex flex-col sm:flex-row sm:items-center gap-2">
                        <p className="text-amber-900 text-sm flex-1">
                            {__x('Viewing as :name. Changes are disabled.', { name: <strong>{impersonating.name}</strong> })}
                        </p>
                        <button
                            type="button"
                            onClick={() => router.post('/impersonate/stop')}
                            className="px-3 py-1.5 bg-amber-600 text-white text-sm rounded-md hover:bg-amber-700"
                        >
                            {__('Return to admin')}
                        </button>
                    </div>
                )}
                {flash?.success && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-green-800 text-sm">{flash.success}</p>
                    </div>
                )}
                {flash?.error && (
                    <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-yellow-800 text-sm">{flash.error}</p>
                    </div>
                )}
                {children}
            </main>
        </div>
    );
}
