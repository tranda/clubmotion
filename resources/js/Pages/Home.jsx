import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import Layout from '../Components/Layout';
import NextTrainingsCard from '../Components/Trainings/NextTrainingsCard';
import NextSessionCard from '../Components/Trainings/NextSessionCard';
import { newsDate } from '../Components/News/format';
import { pollTime } from '../Components/Polls/format';
import useRefreshOnReturn from '../Components/useRefreshOnReturn';
import PushPrompt from '../Components/PushPrompt';
import PasskeyPrompt from '../Components/PasskeyPrompt';
import { __ } from '../i18n';

export default function Home({ nextTrainings = [], nextSession = null, latestNews = [], openPolls = [], offerPasskey = false }) {
    const { auth, appVersion, clubName } = usePage().props;
    const userRole = auth.user?.role?.name || 'user';
    const canManage = userRole === 'admin' || userRole === 'superuser';
    const isAdmin = userRole === 'admin';
    useRefreshOnReturn(['nextSession', 'latestNews', 'openPolls']);

    // /next-training (shared link) opens Home at the "I'm coming" card and highlights it.
    const [highlight, setHighlight] = useState(false);
    useEffect(() => {
        if (window.location.hash !== '#next-training') return;
        document.getElementById('next-training')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHighlight(true);
        const t = setTimeout(() => setHighlight(false), 2500);
        return () => clearTimeout(t);
    }, []);

    return (
        <Layout>
            <div className="min-h-[calc(100vh-5rem)] flex flex-col py-8">
                <div className="text-center mb-8">
                    {auth.user?.hasMember && (
                        <Link
                            href="/my-card"
                            className="inline-flex items-center gap-2 mb-4 px-4 py-2 rounded-full text-sm font-semibold text-white shadow-md hover:shadow-lg hover:brightness-110 transition"
                            style={{ background: 'linear-gradient(135deg, #30afb8, #1c9ba4)' }}
                        >
                            <svg className="w-5 h-5" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                            </svg>
                            {__('Show Card')}
                        </Link>
                    )}
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">{__('Welcome to :club', { club: clubName || 'ClubMotion' })}</h1>
                    <p className="text-sm sm:text-base text-gray-600">{canManage ? __('Manage your club members and payments efficiently') : __('Your club member portal')}</p>
                </div>

                <div className="flex-1">
                    <PushPrompt />
                    <PasskeyPrompt offer={offerPasskey} />

                    {/* Open polls the member hasn't answered yet */}
                    {openPolls.length > 0 && (
                        <section className="mb-8">
                            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{__('Your vote is needed')}</h2>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {openPolls.map((p) => (
                                    <Link key={p.id} href={`/polls/${p.id}`} className="flex items-center justify-between gap-3 bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow border-l-4 border-amber-500">
                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-gray-900 leading-snug">{p.question}</h3>
                                            {p.closes_at && <p className="mt-0.5 text-xs text-gray-500">{__('Open until :time', { time: pollTime(p.closes_at) })}</p>}
                                        </div>
                                        <span className="shrink-0 px-3 py-1.5 text-sm font-medium text-white bg-amber-500 rounded-lg">{__('Vote')}</span>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Club news of the last 30 days */}
                    {latestNews.length > 0 && (
                        <section className="mb-8">
                            <div className="mb-2 flex items-baseline justify-between">
                                <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{__('News')}</h2>
                                <Link href="/news" className="text-xs text-blue-600 hover:underline">{__('All news →')}</Link>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {latestNews.map((n) => (
                                    <Link key={n.id} href={`/news/${n.id}`} className="block bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow border-l-4 border-blue-500">
                                        <div className="text-xs text-gray-500">{newsDate(n.published_at)}</div>
                                        <h3 className="mt-0.5 font-semibold text-gray-900 leading-snug">{n.title}</h3>
                                        {n.excerpt && <p className="mt-1 text-sm text-gray-600 line-clamp-2">{n.excerpt}</p>}
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Next trainings: a light reminder row, set apart from the menu cards */}
                    <section id="next-training" className="mb-8 scroll-mt-20">
                        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{__('Next trainings')}</h2>
                        {nextSession && (
                            <div className={`mb-3 rounded-lg transition-shadow duration-700 ${highlight ? 'ring-4 ring-blue-300' : ''}`}>
                                <NextSessionCard session={nextSession} />
                            </div>
                        )}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                            <NextTrainingsCard trainings={nextTrainings} />
                        </div>
                    </section>

                    {/* Dashboard Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {canManage ? (
                        <>
                            {/* Members Card - Admin/Superuser only */}
                            <Link
                                href="/members"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-blue-100 rounded-full">
                                        <svg className="w-6 h-6 text-blue-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Members')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('View and manage club members')}</p>
                            </Link>

                            {/* Attendance Card - Admin/Superuser only */}
                            <Link
                                href="/attendance"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-green-100 rounded-full">
                                        <svg className="w-6 h-6 text-green-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Attendance')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Track member attendance')}</p>
                            </Link>

                            {/* Trainings Card */}
                            <Link
                                href="/trainings"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-sky-100 rounded-full">
                                        <svg className="w-6 h-6 text-sky-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Trainings')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Water and gym trainings and exercises')}</p>
                            </Link>

                            {/* Payments Card - Admin/Superuser only */}
                            <Link
                                href="/payments"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-yellow-100 rounded-full">
                                        <svg className="w-6 h-6 text-yellow-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Payments')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Track membership payments')}</p>
                            </Link>

                            {/* My Payments Card - staff who are also members (own fees, QR code) */}
                            {auth.user?.hasMember && (
                                <Link
                                    href="/my-payments"
                                    className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                                >
                                    <div className="mb-2">
                                        <div className="inline-flex p-2 bg-yellow-100 rounded-full">
                                            <svg className="w-6 h-6 text-yellow-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                <path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('My Payments')}</h2>
                                    <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Your fees and the QR code to pay')}</p>
                                </Link>
                            )}

                            {/* Achievements Card */}
                            <Link
                                href="/achievements"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-purple-100 rounded-full">
                                        <svg className="w-6 h-6 text-purple-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Achievements')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('View personal and club achievements')}</p>
                            </Link>

                            {/* Ledger Card - Admin/Superuser */}
                            {canManage && (
                                <Link
                                    href="/ledger"
                                    className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                                >
                                    <div className="mb-2">
                                        <div className="inline-flex p-2 bg-teal-100 rounded-full">
                                            <svg className="w-6 h-6 text-teal-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                <path d="M9 17v-2a4 4 0 014-4h6m-6 0V7a4 4 0 00-4-4H5a2 2 0 00-2 2v14a2 2 0 002 2h4m6-12l4 4-4 4" />
                                            </svg>
                                        </div>
                                    </div>
                                    <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Ledger')}</h2>
                                    <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Daily cash-book: income, expenses, balances')}</p>
                                </Link>
                            )}

                            {/* Custom payments Card - Admin/Superuser */}
                            {canManage && (
                                <Link
                                    href="/custom-payments"
                                    className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                                >
                                    <div className="mb-2">
                                        <div className="inline-flex p-2 bg-rose-100 rounded-full">
                                            <svg className="w-6 h-6 text-rose-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                <path d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Custom payments')}</h2>
                                    <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Per-member payments, not counted into the Ledger')}</p>
                                </Link>
                            )}

                            {/* Notes Card - Admin/Superuser */}
                            {canManage && (
                                <Link
                                    href="/notes"
                                    className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                                >
                                    <div className="mb-2">
                                        <div className="inline-flex p-2 bg-indigo-100 rounded-full">
                                            <svg className="w-6 h-6 text-indigo-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Notes')}</h2>
                                    <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Shared staff notes with images and attachments')}</p>
                                </Link>
                            )}

                            {/* Tools Card - Admin/Superuser */}
                            {canManage && (
                                <Link
                                    href="/tools"
                                    className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                                >
                                    <div className="mb-2">
                                        <div className="inline-flex p-2 bg-orange-100 rounded-full">
                                            <svg className="w-6 h-6 text-orange-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                <path d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085" />
                                            </svg>
                                        </div>
                                    </div>
                                    <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Tools')}</h2>
                                    <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Admin utilities (time calculator, ...)')}</p>
                                </Link>
                            )}
                        </>
                    ) : (
                        <>
                            {/* Members Card - coaches (view only) */}
                            {userRole === 'coach' && (
                                <Link
                                    href="/members"
                                    className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                                >
                                    <div className="mb-2">
                                        <div className="inline-flex p-2 bg-blue-100 rounded-full">
                                            <svg className="w-6 h-6 text-blue-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                                <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Members')}</h2>
                                    <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Members of the club (view)')}</p>
                                </Link>
                            )}

                            {/* My Profile Card - Regular users */}
                            <Link
                                href="/my-profile"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-blue-100 rounded-full">
                                        <svg className="w-6 h-6 text-blue-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('My Profile')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('View your member information')}</p>
                            </Link>

                            {/* Attendance Card - Regular users */}
                            <Link
                                href="/attendance"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-green-100 rounded-full">
                                        <svg className="w-6 h-6 text-green-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Attendance')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('View attendance records')}</p>
                            </Link>

                            {/* Trainings Card */}
                            <Link
                                href="/trainings"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-sky-100 rounded-full">
                                        <svg className="w-6 h-6 text-sky-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Trainings')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Water and gym trainings and exercises')}</p>
                            </Link>

                            {/* My Payments Card - Regular users */}
                            <Link
                                href="/my-payments"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-yellow-100 rounded-full">
                                        <svg className="w-6 h-6 text-yellow-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('My Payments')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('View your payment obligations')}</p>
                            </Link>

                            {/* News Card - Regular users */}
                            <Link
                                href="/news"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-blue-100 rounded-full">
                                        <svg className="w-6 h-6 text-blue-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('News')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Club news')}</p>
                            </Link>

                            {/* Documents Card - Regular users */}
                            <Link
                                href="/documents"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-orange-100 rounded-full">
                                        <svg className="w-6 h-6 text-orange-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Documents')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Forms and the statute')}</p>
                            </Link>

                            {/* Members directory Card - Regular users */}
                            <Link
                                href="/directory"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-teal-100 rounded-full">
                                        <svg className="w-6 h-6 text-teal-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Members directory')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('Contacts of club members')}</p>
                            </Link>

                            {/* Achievements Card - Regular users */}
                            <Link
                                href="/achievements"
                                className="flex flex-col bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                            >
                                <div className="mb-2">
                                    <div className="inline-flex p-2 bg-purple-100 rounded-full">
                                        <svg className="w-6 h-6 text-purple-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold leading-tight text-gray-900">{__('Achievements')}</h2>
                                <p className="mt-1 hidden sm:block text-xs text-gray-500 line-clamp-2">{__('View personal and club achievements')}</p>
                            </Link>
                        </>
                    )}
                    </div>
                </div>

                {/* Footer - Only on Home page, aligned to bottom */}
                <div className="mt-auto pt-8 border-t border-gray-200">
                    <div className="flex justify-between items-center text-sm text-gray-600">
                        <span>{__('Made by Zoran Trandafilovic')}</span>
                        <span>{__('Version :version', { version: appVersion })}</span>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
